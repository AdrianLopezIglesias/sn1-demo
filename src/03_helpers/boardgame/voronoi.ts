export type vec2_type = { x: number; y: number };

export function point_in_rect(px: number, py: number, center: vec2_type, width: number, height: number): boolean {
    const hx = width / 2;
    const hy = height / 2;
    return px >= center.x - hx && px <= center.x + hx && py >= center.y - hy && py <= center.y + hy;
}

export function point_in_square(px: number, py: number, center: vec2_type, size: number): boolean {
    return point_in_rect(px, py, center, size, size);
}

export function rect_corners(center: vec2_type, width: number, height: number): vec2_type[] {
    const hx = width / 2;
    const hy = height / 2;
    return [
        { x: center.x - hx, y: center.y - hy },
        { x: center.x + hx, y: center.y - hy },
        { x: center.x + hx, y: center.y + hy },
        { x: center.x - hx, y: center.y + hy },
    ];
}

/** Random sites inside a rect, kept away from edges and each other when possible. */
export function sample_sites_in_rect(
    board_center: vec2_type,
    board_width: number,
    board_height: number,
    count: number,
    margin = 24,
    min_dist = 36,
): vec2_type[] {
    const hx = board_width / 2 - margin;
    const hy = board_height / 2 - margin;
    const sites: vec2_type[] = [];
    const max_attempts = count * 50;

    for (let attempt = 0; attempt < max_attempts && sites.length < count; attempt++) {
        const p = {
            x: board_center.x + (Math.random() * 2 - 1) * hx,
            y: board_center.y + (Math.random() * 2 - 1) * hy,
        };
        let ok = true;
        for (const s of sites) {
            if (Math.hypot(p.x - s.x, p.y - s.y) < min_dist) {
                ok = false;
                break;
            }
        }
        if (ok) sites.push(p);
    }

    while (sites.length < count) {
        sites.push({
            x: board_center.x + (Math.random() * 2 - 1) * hx,
            y: board_center.y + (Math.random() * 2 - 1) * hy,
        });
    }

    return sites;
}

export function nearest_site_index(px: number, py: number, sites: vec2_type[]): number {
    let best = 0;
    let best_d = Infinity;
    for (let i = 0; i < sites.length; i++) {
        const d = Math.hypot(px - sites[i].x, py - sites[i].y);
        if (d < best_d) {
            best_d = d;
            best = i;
        }
    }
    return best;
}

function clip_closer_to_a(poly: vec2_type[], a: vec2_type, b: vec2_type): vec2_type[] {
    if (poly.length === 0) return poly;

    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const rhs = b.x * b.x + b.y * b.y - (a.x * a.x + a.y * a.y);

    const inside = (p: vec2_type) => 2 * (p.x * dx + p.y * dy) <= rhs + 1e-9;

    const out: vec2_type[] = [];
    for (let i = 0; i < poly.length; i++) {
        const cur = poly[i];
        const prev = poly[(i + poly.length - 1) % poly.length];
        const cur_in = inside(cur);
        const prev_in = inside(prev);

        if (cur_in !== prev_in) {
            const denom = 2 * ((cur.x - prev.x) * dx + (cur.y - prev.y) * dy);
            const t = Math.abs(denom) < 1e-12 ? 0.5 : (rhs - 2 * (prev.x * dx + prev.y * dy)) / denom;
            const tt = Math.max(0, Math.min(1, t));
            out.push({
                x: prev.x + (cur.x - prev.x) * tt,
                y: prev.y + (cur.y - prev.y) * tt,
            });
        }
        if (cur_in) out.push(cur);
    }
    return out;
}

/** Voronoi cell polygon for site i, clipped to the board rect. */
export function voronoi_cell_polygon(
    site_index: number,
    sites: vec2_type[],
    board_center: vec2_type,
    board_width: number,
    board_height: number,
): vec2_type[] {
    let poly = rect_corners(board_center, board_width, board_height);
    const a = sites[site_index];
    for (let j = 0; j < sites.length; j++) {
        if (j === site_index) continue;
        poly = clip_closer_to_a(poly, a, sites[j]);
        if (poly.length === 0) break;
    }
    return poly;
}

/**
 * Cell adjacency: shared polygon edges (2 cells per internal edge).
 */
export function build_voronoi_adjacency(
    sites: vec2_type[],
    section_ids: string[],
    board_center: vec2_type,
    board_width: number,
    board_height: number,
    quantize_step = 3,
): Map<string, string[]> {
    const edge_to_cells = new Map<string, Set<string>>();
    for (let i = 0; i < sites.length; i++) {
        const poly = voronoi_cell_polygon(i, sites, board_center, board_width, board_height);
        const sid = section_ids[i];
        for (let e = 0; e < poly.length; e++) {
            const a = poly[e];
            const b = poly[(e + 1) % poly.length];
            const ka = quantize_key(a.x, a.y, quantize_step);
            const kb = quantize_key(b.x, b.y, quantize_step);
            if (ka === kb) continue;
            const edge_key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
            let set = edge_to_cells.get(edge_key);
            if (!set) {
                set = new Set();
                edge_to_cells.set(edge_key, set);
            }
            set.add(sid);
        }
    }

    const adj = new Map<string, Set<string>>();
    for (const id of section_ids) adj.set(id, new Set());
    for (const cells of edge_to_cells.values()) {
        if (cells.size < 2) continue;
        const list = [...cells];
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                adj.get(list[i])!.add(list[j]);
                adj.get(list[j])!.add(list[i]);
            }
        }
    }

    const out = new Map<string, string[]>();
    for (const [id, set] of adj) out.set(id, [...set]);
    return out;
}

export type voronoi_vertex_slot_type = {
    center: vec2_type;
    /** Hub radius before merge; covering radius after merge. */
    radius: number;
    neighbor_section_ids: string[];
};

function quantize_key(x: number, y: number, step: number): string {
    const qx = Math.round(x / step) * step;
    const qy = Math.round(y / step) * step;
    return `${qx},${qy}`;
}

function centroid(points: vec2_type[]): vec2_type {
    let x = 0;
    let y = 0;
    for (const p of points) {
        x += p.x;
        y += p.y;
    }
    const n = Math.max(1, points.length);
    return { x: x / n, y: y / n };
}

/**
 * Build settlement slots from unique cell-polygon vertices shared by 2+ cells.
 */
export function build_voronoi_vertex_slots(
    sites: vec2_type[],
    section_ids: string[],
    board_center: vec2_type,
    board_width: number,
    board_height: number,
    quantize_step = 2,
): voronoi_vertex_slot_type[] {
    type Acc = { x: number; y: number; n: number; neighbors: Set<string> };
    const map = new Map<string, Acc>();

    for (let i = 0; i < sites.length; i++) {
        const poly = voronoi_cell_polygon(i, sites, board_center, board_width, board_height);
        const section_id = section_ids[i];
        for (const p of poly) {
            const key = quantize_key(p.x, p.y, quantize_step);
            let acc = map.get(key);
            if (!acc) {
                acc = { x: p.x, y: p.y, n: 0, neighbors: new Set() };
                map.set(key, acc);
            }
            acc.x = (acc.x * acc.n + p.x) / (acc.n + 1);
            acc.y = (acc.y * acc.n + p.y) / (acc.n + 1);
            acc.n += 1;
            acc.neighbors.add(section_id);
        }
    }

    const slots: voronoi_vertex_slot_type[] = [];
    for (const acc of map.values()) {
        if (acc.neighbors.size < 2) continue;
        slots.push({
            center: { x: acc.x, y: acc.y },
            radius: 0,
            neighbor_section_ids: [...acc.neighbors],
        });
    }
    return slots;
}

/**
 * Merge vertex slots whose hub circles touch/overlap (dist <= 2*hub_radius).
 * Each cluster becomes one covering circle (center + expanded radius).
 * Neighbors are the union of all members.
 */
export function merge_touching_vertex_slots(slots: voronoi_vertex_slot_type[], hub_radius: number): voronoi_vertex_slot_type[] {
    const n = slots.length;
    if (n === 0) return [];

    const touch_dist = hub_radius * 2;
    const parent = Array.from({ length: n }, (_, i) => i);

    const find = (i: number): number => {
        let r = i;
        while (parent[r] !== r) r = parent[r];
        let x = i;
        while (parent[x] !== x) {
            const p = parent[x];
            parent[x] = r;
            x = p;
        }
        return r;
    };
    const unite = (a: number, b: number) => {
        const ra = find(a);
        const rb = find(b);
        if (ra !== rb) parent[rb] = ra;
    };

    for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
            const d = Math.hypot(slots[i].center.x - slots[j].center.x, slots[i].center.y - slots[j].center.y);
            if (d <= touch_dist + 1e-6) unite(i, j);
        }
    }

    const groups = new Map<number, number[]>();
    for (let i = 0; i < n; i++) {
        const r = find(i);
        const list = groups.get(r) ?? [];
        list.push(i);
        groups.set(r, list);
    }

    const merged: voronoi_vertex_slot_type[] = [];
    for (const idxs of groups.values()) {
        const hubs: vec2_type[] = [];
        const neighbors = new Set<string>();
        for (const i of idxs) {
            hubs.push(slots[i].center);
            for (const id of slots[i].neighbor_section_ids) neighbors.add(id);
        }
        const center = centroid(hubs);
        let max_hub_dist = 0;
        for (const h of hubs) {
            const d = Math.hypot(h.x - center.x, h.y - center.y);
            if (d > max_hub_dist) max_hub_dist = d;
        }
        merged.push({
            center,
            radius: max_hub_dist + hub_radius,
            neighbor_section_ids: [...neighbors],
        });
    }
    return merged;
}

export function point_in_circle(px: number, py: number, center: vec2_type, radius: number): boolean {
    return Math.hypot(px - center.x, py - center.y) <= radius;
}
