import type { nav_mesh_generator_definition } from "../map/nav_mesh_generator";
import { distance } from "../math/geometry";

type node_type = {
    c: number;
    r: number;
    g: number;
    h: number;
    f: number;
    parent?: node_type;
};

/**
 * Grid A* on the inflated navmesh.
 * Snaps start/goal to nearest walkable cells so units in corners still path.
 * allowed, when given, says which world points the walker may step on (a worker only walks rooms she knows);
 * a goal outside them gets the partial path toward the closest allowed cell.
 */
export function calculate_grid_path(
    start_x: number,
    start_y: number,
    end_x: number,
    end_y: number,
    nav_mesh: nav_mesh_generator_definition,
    _padding: number = 5,
    allowed: ((x: number, y: number) => boolean) | null = null,
): { x: number; y: number }[] {
    // Each cell is asked once per search.
    const allowed_cells = new Map<number, boolean>();
    const cell_allowed = (c: number, r: number): boolean => {
        if (allowed === null) return true;
        const key = c * 100003 + r;
        let ok = allowed_cells.get(key);
        if (ok === undefined) {
            const p = nav_mesh.cell_center(c, r);
            ok = allowed(p.x, p.y);
            allowed_cells.set(key, ok);
        }
        return ok;
    };
    const start_snap = nav_mesh.nearest_walkable(start_x, start_y);
    const end_snap = nav_mesh.nearest_walkable(end_x, end_y);

    const start_cell = nav_mesh.world_to_cell(start_snap.x, start_snap.y);
    const end_cell = nav_mesh.world_to_cell(end_snap.x, end_snap.y);

    // Already same cell
    if (start_cell.c === end_cell.c && start_cell.r === end_cell.r) {
        return [
            { x: start_x, y: start_y },
            { x: end_x, y: end_y },
        ];
    }

    if (nav_mesh.is_blocked_cell(start_cell.c, start_cell.r) || nav_mesh.is_blocked_cell(end_cell.c, end_cell.r)) {
        return [];
    }

    const open: node_type[] = [];
    const open_index = new Map<string, node_type>();
    const closed = new Set<string>();

    const h0 = distance(start_cell.c, start_cell.r, end_cell.c, end_cell.r);
    const start_node: node_type = {
        c: start_cell.c,
        r: start_cell.r,
        g: 0,
        h: h0,
        f: h0,
    };
    open.push(start_node);
    open_index.set(`${start_node.c},${start_node.r}`, start_node);

    let closest = start_node;
    const max_iters = nav_mesh.cols * nav_mesh.rows;
    let iters = 0;

    while (open.length > 0 && iters++ < max_iters) {
        // Pop lowest f (linear scan — fine for dungeon grid size)
        let best_i = 0;
        for (let i = 1; i < open.length; i++) {
            if (open[i].f < open[best_i].f) best_i = i;
        }
        const current = open[best_i];
        open[best_i] = open[open.length - 1];
        open.pop();
        open_index.delete(`${current.c},${current.r}`);

        const ck = `${current.c},${current.r}`;
        if (closed.has(ck)) continue;
        closed.add(ck);

        if (current.h < closest.h) closest = current;

        if (current.c === end_cell.c && current.r === end_cell.r) {
            return reconstruct(current, start_x, start_y, end_x, end_y, nav_mesh, allowed);
        }

        const neighbors = [
            [0, -1],
            [0, 1],
            [-1, 0],
            [1, 0],
            [-1, -1],
            [1, -1],
            [-1, 1],
            [1, 1],
        ];

        for (const [dc, dr] of neighbors) {
            const nc = current.c + dc;
            const nr = current.r + dr;
            if (!nav_mesh.in_bounds(nc, nr)) continue;
            if (nav_mesh.is_blocked_cell(nc, nr, true)) continue;
            if (!cell_allowed(nc, nr)) continue;
            if (closed.has(`${nc},${nr}`)) continue;

            // No corner-cutting through walls
            if (dc !== 0 && dr !== 0) {
                if (
                    nav_mesh.is_blocked_cell(current.c + dc, current.r, true) ||
                    nav_mesh.is_blocked_cell(current.c, current.r + dr, true)
                ) {
                    continue;
                }
            }

            const step = dc !== 0 && dr !== 0 ? 1.414 : 1;
            // Slight preference for open space (distance field)
            const room = nav_mesh.distance_field[nc]?.[nr] ?? 1;
            const room_cost = room > 0 ? 1 / (1 + room * 0.05) : 1;
            const g = current.g + step * (0.85 + room_cost * 0.15);
            const key = `${nc},${nr}`;
            const existing = open_index.get(key);
            if (existing && g >= existing.g) continue;

            const h = distance(nc, nr, end_cell.c, end_cell.r);
            if (existing) {
                existing.g = g;
                existing.f = g + h;
                existing.parent = current;
            } else {
                const node: node_type = { c: nc, r: nr, g, h, f: g + h, parent: current };
                open.push(node);
                open_index.set(key, node);
            }
        }
    }

    // Partial path toward closest reachable
    // With limits, she stops at the closest allowed cell instead of stepping out to an end she may not reach.
    if (allowed !== null) return reconstruct(closest, start_x, start_y, closest_point(closest, nav_mesh).x, closest_point(closest, nav_mesh).y, nav_mesh, allowed);
    return reconstruct(closest, start_x, start_y, end_snap.x, end_snap.y, nav_mesh);
}

function closest_point(node: node_type, nav_mesh: nav_mesh_generator_definition): { x: number; y: number } {
    return nav_mesh.cell_center(node.c, node.r);
}

function reconstruct(
    end_node: node_type,
    start_x: number,
    start_y: number,
    end_x: number,
    end_y: number,
    nav_mesh: nav_mesh_generator_definition,
    allowed: ((x: number, y: number) => boolean) | null = null,
): { x: number; y: number }[] {
    const cells: node_type[] = [];
    let curr: node_type | undefined = end_node;
    while (curr) {
        cells.push(curr);
        curr = curr.parent;
    }
    cells.reverse();

    const path: { x: number; y: number }[] = [{ x: start_x, y: start_y }];
    for (const n of cells) {
        const p = nav_mesh.cell_center(n.c, n.r);
        const last = path[path.length - 1];
        if (distance(last.x, last.y, p.x, p.y) > 1) path.push(p);
    }

    // Only append true end if last cell is the goal neighborhood
    const last = path[path.length - 1];
    if (distance(last.x, last.y, end_x, end_y) > 2) {
        // Don't force into rock
        if (!nav_mesh.is_blocked_world(end_x, end_y, true)) {
            path.push({ x: end_x, y: end_y });
        } else {
            const snap = nav_mesh.nearest_walkable(end_x, end_y);
            if (distance(last.x, last.y, snap.x, snap.y) > 2) path.push(snap);
        }
    }

    return smooth_path(path, nav_mesh, allowed);
}

/** String-pull: drop intermediate waypoints with clear LOS (and, with limits, a straight line that stays inside them). */
function smooth_path(
    path: { x: number; y: number }[],
    nav_mesh: nav_mesh_generator_definition,
    allowed: ((x: number, y: number) => boolean) | null = null,
): { x: number; y: number }[] {
    if (path.length <= 2) return path;
    const out: { x: number; y: number }[] = [path[0]];
    let i = 0;
    while (i < path.length - 1) {
        let best = i + 1;
        for (let j = path.length - 1; j > i + 1; j--) {
            if (line_walkable(path[i].x, path[i].y, path[j].x, path[j].y, nav_mesh, allowed)) {
                best = j;
                break;
            }
        }
        out.push(path[best]);
        i = best;
    }
    return out;
}

function line_walkable(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    nav_mesh: nav_mesh_generator_definition,
    allowed: ((x: number, y: number) => boolean) | null = null,
): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const step = nav_mesh.cell_size * 0.4;
    const n = Math.max(1, Math.ceil(dist / step));
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x1 + dx * t;
        const y = y1 + dy * t;
        if (nav_mesh.is_blocked_world(x, y, true)) return false;
        if (allowed !== null && !allowed(x, y)) return false;
    }
    return true;
}
