import type { chamber_dungeon_type } from "./generate_chamber_dungeon";
import type { rng_definition } from "../../02_engine/rng";

export type explore_map_ring_type = "start" | "porch" | "mid" | "deep";

export type explore_map_node_type = {
    section_id: string;
    hop: number;
    degree: number;
    ring: explore_map_ring_type;
    neighbor_section_ids: string[];
    parent_section_id: string | null;
};

export type explore_map_graph_type = {
    start_section_id: string;
    nodes: Map<string, explore_map_node_type>;
    max_hop: number;
};

export function shuffle_items<T>(rng: rng_definition, items: readonly T[]): T[] {
    const pool = [...items];
    for (let i = pool.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = pool[i]!;
        pool[i] = pool[j]!;
        pool[j] = tmp;
    }
    return pool;
}

export function build_explore_map_graph(dungeon: chamber_dungeon_type): explore_map_graph_type {
    const hop = new Map<string, number>();
    const parent = new Map<string, string | null>();
    hop.set(dungeon.start_room_id, 0);
    parent.set(dungeon.start_room_id, null);
    const queue = [dungeon.start_room_id];
    const neighbors_of = new Map(dungeon.chambers.map((chamber) => [chamber.section_id, chamber.neighbor_section_ids]));
    for (let i = 0; i < queue.length; i++) {
        const id = queue[i]!;
        const here = hop.get(id) ?? 0;
        for (const next of neighbors_of.get(id) ?? []) {
            if (hop.has(next)) continue;
            hop.set(next, here + 1);
            parent.set(next, id);
            queue.push(next);
        }
    }
    let max_hop = 0;
    for (const value of hop.values()) {
        if (value > max_hop) max_hop = value;
    }
    for (const chamber of dungeon.chambers) {
        if (hop.has(chamber.section_id)) continue;
        max_hop += 1;
        hop.set(chamber.section_id, max_hop);
        parent.set(chamber.section_id, null);
    }
    const nodes = new Map<string, explore_map_node_type>();
    for (const chamber of dungeon.chambers) {
        const here = hop.get(chamber.section_id) ?? 0;
        nodes.set(chamber.section_id, {
            section_id: chamber.section_id,
            hop: here,
            degree: chamber.neighbor_section_ids.length,
            ring: ring_of(here, max_hop, chamber.section_id === dungeon.start_room_id),
            neighbor_section_ids: [...chamber.neighbor_section_ids],
            parent_section_id: parent.get(chamber.section_id) ?? null,
        });
    }
    return {
        start_section_id: dungeon.start_room_id,
        nodes,
        max_hop,
    };
}

export function path_from_start(graph: explore_map_graph_type, goal_id: string): string[] {
    const out: string[] = [];
    const seen = new Set<string>();
    let cur: string | null = goal_id;
    while (cur && !seen.has(cur)) {
        seen.add(cur);
        out.push(cur);
        cur = graph.nodes.get(cur)?.parent_section_id ?? null;
    }
    out.reverse();
    if (out[0] !== graph.start_section_id) return [];
    return out;
}

export function hop_between(graph: explore_map_graph_type, from_id: string, to_id: string): number {
    if (from_id === to_id) return 0;
    const dist = new Map<string, number>([[from_id, 0]]);
    const queue = [from_id];
    for (let i = 0; i < queue.length; i++) {
        const id = queue[i]!;
        const here = dist.get(id) ?? 0;
        const node = graph.nodes.get(id);
        if (!node) continue;
        for (const next of node.neighbor_section_ids) {
            if (dist.has(next)) continue;
            if (next === to_id) return here + 1;
            dist.set(next, here + 1);
            queue.push(next);
        }
    }
    return Number.POSITIVE_INFINITY;
}

function ring_of(hop: number, max_hop: number, is_start: boolean): explore_map_ring_type {
    if (is_start || hop === 0) return "start";
    if (hop === 1) return "porch";
    if (hop >= 4) return "deep";
    if (hop === max_hop && max_hop >= 2) return "deep";
    return "mid";
}
