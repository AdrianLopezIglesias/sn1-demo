import type { nav_mesh_generator_definition } from "../map/nav_mesh_generator";

const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
] as const;

export function walk_distances_from(nav_mesh: nav_mesh_generator_definition, x: number, y: number): (tx: number, ty: number) => number {
    const snap = nav_mesh.nearest_walkable(x, y);
    const start = nav_mesh.world_to_cell(snap.x, snap.y);
    const dist = Array.from({ length: nav_mesh.cols }, () => Array(nav_mesh.rows).fill(Infinity));

    if (!nav_mesh.in_bounds(start.c, start.r) || nav_mesh.is_blocked_cell(start.c, start.r, true)) {
        return () => Infinity;
    }

    dist[start.c][start.r] = 0;
    const q: { c: number; r: number }[] = [{ c: start.c, r: start.r }];
    let head = 0;
    while (head < q.length) {
        const cur = q[head++];
        const d = dist[cur.c][cur.r];
        for (const [dc, dr] of dirs) {
            const nc = cur.c + dc;
            const nr = cur.r + dr;
            if (!nav_mesh.in_bounds(nc, nr)) continue;
            if (nav_mesh.is_blocked_cell(nc, nr, true)) continue;
            if (dist[nc][nr] <= d + 1) continue;
            dist[nc][nr] = d + 1;
            q.push({ c: nc, r: nr });
        }
    }

    const cell_size = nav_mesh.cell_size;
    return (tx: number, ty: number) => {
        const end_snap = nav_mesh.nearest_walkable(tx, ty);
        const end = nav_mesh.world_to_cell(end_snap.x, end_snap.y);
        if (!nav_mesh.in_bounds(end.c, end.r)) return Infinity;
        const cells = dist[end.c][end.r];
        if (!Number.isFinite(cells)) return Infinity;
        return cells * cell_size;
    };
}
