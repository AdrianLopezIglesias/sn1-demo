import type { generated_chamber_type } from "../boardgame/generate_chamber_dungeon";
import type { rng_definition } from "../../02_engine/rng";
import type { rts2_base_region_type } from "../../01_types/components/rts2_base_regions_component";

export type room_graph_type = {
    neighbors: Map<string, string[]>;
};

const seed_count = 4;
const min_hops = 3;
const max_hops = 5;
const reuse_penalty = 4;

export function room_graph_from_chambers(chambers: readonly generated_chamber_type[]): room_graph_type {
    const neighbors = new Map<string, string[]>();
    for (const chamber of chambers) {
        neighbors.set(chamber.section_id, [...chamber.neighbor_section_ids]);
    }
    return { neighbors };
}

type bfs_type = {
    dist: Map<string, number>;
    parent: Map<string, string | null>;
};

function bfs(graph: room_graph_type, start_id: string): bfs_type {
    const dist = new Map<string, number>([[start_id, 0]]);
    const parent = new Map<string, string | null>([[start_id, null]]);
    const queue = [start_id];
    for (let i = 0; i < queue.length; i++) {
        const id = queue[i]!;
        const here = dist.get(id) ?? 0;
        for (const next of graph.neighbors.get(id) ?? []) {
            if (dist.has(next)) continue;
            dist.set(next, here + 1);
            parent.set(next, id);
            queue.push(next);
        }
    }
    return { dist, parent };
}

function shuffle_ids(rng: rng_definition, ids: string[]): string[] {
    const pool = [...ids];
    for (let i = pool.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = pool[i]!;
        pool[i] = pool[j]!;
        pool[j] = tmp;
    }
    return pool;
}

function path_home_to_seed(parent: Map<string, string | null>, home_id: string, seed_id: string): string[] {
    const rooms: string[] = [];
    const seen = new Set<string>();
    let cur: string | null = seed_id;
    while (cur && !seen.has(cur)) {
        seen.add(cur);
        rooms.push(cur);
        if (cur === home_id) break;
        cur = parent.get(cur) ?? null;
    }
    if (!rooms.includes(home_id)) rooms.push(home_id);
    return rooms;
}

export function room_hop_distance(graph: room_graph_type, from_id: string, to_id: string): number {
    if (from_id === to_id) return 0;
    return bfs(graph, from_id).dist.get(to_id) ?? Number.POSITIVE_INFINITY;
}

function hop(graph: room_graph_type, from_id: string, to_id: string): number {
    return room_hop_distance(graph, from_id, to_id);
}

function pick_region_seeds(graph: room_graph_type, home_id: string, rng: rng_definition, count: number): string[] {
    const from_home = bfs(graph, home_id);
    const in_band = (lo: number, hi: number) =>
        [...from_home.dist.entries()].filter(([id, d]) => id !== home_id && d >= lo && d <= hi).map(([id]) => id);

    let candidates = in_band(min_hops, max_hops);
    if (candidates.length < count) candidates = in_band(2, 6);
    if (candidates.length === 0) {
        candidates = [...from_home.dist.keys()].filter((id) => id !== home_id);
    }
    const pool = shuffle_ids(rng, candidates);
    const picked: string[] = [];
    while (picked.length < count && pool.length > 0) {
        let best_id = pool[0]!;
        let best_spread = -1;
        for (const id of pool) {
            if (picked.includes(id)) continue;
            const spread = picked.length === 0 ? 0 : Math.min(...picked.map((s) => hop(graph, s, id)));
            if (spread > best_spread) {
                best_spread = spread;
                best_id = id;
            }
        }
        picked.push(best_id);
        const i = pool.indexOf(best_id);
        if (i >= 0) pool.splice(i, 1);
    }
    return picked;
}

function frontier(graph: room_graph_type, room_set: Set<string>): string[] {
    const next = new Set<string>();
    for (const id of room_set) {
        for (const n of graph.neighbors.get(id) ?? []) {
            if (!room_set.has(n)) next.add(n);
        }
    }
    return [...next];
}

function pick_next_room(
    ids: string[],
    scores: Map<string, number>,
    hop_from_home: Map<string, number>,
    rng: rng_definition,
): string | null {
    if (ids.length === 0) return null;
    let best_score = Infinity;
    let best_hop = Infinity;
    const tied: string[] = [];
    for (const id of ids) {
        const s = scores.get(id) ?? 1;
        const h = hop_from_home.get(id) ?? Infinity;
        if (s < best_score || (s === best_score && h < best_hop)) {
            best_score = s;
            best_hop = h;
            tied.length = 0;
            tied.push(id);
        } else if (s === best_score && h === best_hop) {
            tied.push(id);
        }
    }
    return tied[rng.generate_int(0, tied.length - 1)] ?? null;
}

export function build_base_regions(
    chambers: readonly generated_chamber_type[],
    home_id: string,
    rng: rng_definition,
): rts2_base_region_type[] {
    const graph = room_graph_from_chambers(chambers);
    const from_home = bfs(graph, home_id);
    const seeds = pick_region_seeds(graph, home_id, rng, seed_count);
    const scores = new Map<string, number>();
    for (const id of graph.neighbors.keys()) scores.set(id, 1);

    const regions: { seed_id: string; rooms: Set<string> }[] = seeds.map((seed_id) => {
        const rooms = new Set(path_home_to_seed(from_home.parent, home_id, seed_id));
        for (const id of rooms) {
            scores.set(id, (scores.get(id) ?? 1) + reuse_penalty);
        }
        return { seed_id, rooms };
    });

    const assigned = () => {
        const all = new Set<string>();
        for (const region of regions) {
            for (const id of region.rooms) all.add(id);
        }
        return all;
    };

    let grew = true;
    while (grew) {
        grew = false;
        const taken = assigned();
        for (const region of regions) {
            const edge = frontier(graph, region.rooms).filter((id) => !taken.has(id));
            const pick = pick_next_room(edge, scores, from_home.dist, rng);
            if (!pick) continue;
            region.rooms.add(pick);
            scores.set(pick, (scores.get(pick) ?? 1) + reuse_penalty);
            taken.add(pick);
            grew = true;
        }
    }

    const leftover = [...graph.neighbors.keys()].filter((id) => !assigned().has(id));
    for (const id of leftover) {
        let best: (typeof regions)[number] | null = null;
        let best_hop = Infinity;
        for (const region of regions) {
            const d = hop(graph, id, region.seed_id);
            if (d < best_hop) {
                best_hop = d;
                best = region;
            }
        }
        best?.rooms.add(id);
    }

    return regions.map((region) => ({
        seed_id: region.seed_id,
        room_ids: [...region.rooms],
    }));
}

export function assign_base_areas(
    chambers: readonly generated_chamber_type[],
    home_ids: readonly string[],
    min_rooms: number,
    max_rooms: number,
    claimed_rooms: ReadonlyMap<string, readonly string[]> = new Map(),
): Map<string, string[]> {
    const graph = room_graph_from_chambers(chambers);
    const room_ids = [...graph.neighbors.keys()];
    const homes = home_ids.filter((id) => graph.neighbors.has(id));
    const home_set = new Set(homes);
    const owners = new Map<string, number[]>();
    const areas = homes.map(() => new Set<string>());

    for (let i = 0; i < homes.length; i++) {
        const home = homes[i]!;
        owners.set(home, [i]);
        areas[i]!.add(home);
    }

    const add = (base: number, room_id: string): boolean => {
        const list = owners.get(room_id) ?? [];
        if (list.includes(base)) return false;
        list.push(base);
        owners.set(room_id, list);
        areas[base]!.add(room_id);
        return true;
    };

    for (let i = 0; i < homes.length; i++) {
        const home = homes[i]!;
        for (const room_id of claimed_rooms.get(home) ?? []) {
            if (!graph.neighbors.has(room_id)) continue;
            if (home_set.has(room_id) && room_id !== home) continue;
            add(i, room_id);
        }
    }

    const owner_count = (room_id: string) => owners.get(room_id)?.length ?? 0;

    const frontier = (base: number): string[] => {
        const next = new Set<string>();
        for (const id of areas[base]!) {
            for (const neighbor of graph.neighbors.get(id) ?? []) {
                if (areas[base]!.has(neighbor)) continue;
                next.add(neighbor);
            }
        }
        return [...next];
    };

    for (let step = 0; step < room_ids.length * homes.length + 8; step++) {
        let grew = false;
        for (let i = 0; i < homes.length; i++) {
            if (areas[i]!.size >= min_rooms) continue;
            const candidates = frontier(i);
            if (candidates.length === 0) continue;
            candidates.sort((a, b) => {
                const by_owners = owner_count(a) - owner_count(b);
                if (by_owners !== 0) return by_owners;
                return hop(graph, homes[i]!, a) - hop(graph, homes[i]!, b);
            });
            if (add(i, candidates[0]!)) grew = true;
        }
        if (!grew) break;
    }

    const unassigned = () => room_ids.filter((id) => owner_count(id) === 0);

    for (let step = 0; step < room_ids.length + 8; step++) {
        const left = unassigned();
        if (left.length === 0) break;
        let grew = false;
        for (const room_id of left) {
            const neighbor_bases: number[] = [];
            for (let i = 0; i < homes.length; i++) {
                const touches = (graph.neighbors.get(room_id) ?? []).some((n) => areas[i]!.has(n));
                if (touches) neighbor_bases.push(i);
            }
            let pool = neighbor_bases;
            if (pool.length === 0) continue;
            const under = pool.filter((i) => areas[i]!.size < max_rooms);
            if (under.length > 0) pool = under;
            pool.sort((a, b) => areas[a]!.size - areas[b]!.size);
            if (add(pool[0]!, room_id)) grew = true;
        }
        if (grew) continue;
        for (const room_id of unassigned()) {
            let best = 0;
            let best_hop = Infinity;
            for (let i = 0; i < homes.length; i++) {
                const d = hop(graph, homes[i]!, room_id);
                if (d >= best_hop) continue;
                best_hop = d;
                best = i;
            }
            add(best, room_id);
        }
        break;
    }

    const out = new Map<string, string[]>();
    for (let i = 0; i < homes.length; i++) {
        out.set(homes[i]!, [...areas[i]!]);
    }
    return out;
}
