import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { walkable_neighbor_map } from "./section_range";
import { portal_destinations } from "./portal_travel";

export type travel_table_type = {
    hops: Map<string, Map<string, number>>;
    first_step: Map<string, Map<string, string>>;
};

export function travel_neighbor_map(manager: entity_manager_definition, champion_id?: string): Map<string, string[]> {
    const walk = walkable_neighbor_map(manager, champion_id);
    const travel = new Map<string, string[]>();
    for (const [id, neigh] of walk) {
        const next = new Set(neigh);
        for (const dest of portal_destinations(manager, id)) {
            if (walk.has(dest)) next.add(dest);
        }
        travel.set(id, [...next]);
    }
    return travel;
}

function bfs_from(graph: Map<string, string[]>, start: string): { hops: Map<string, number>; first: Map<string, string> } {
    const hops = new Map<string, number>([[start, 0]]);
    const first = new Map<string, string>([[start, start]]);
    const queue = [start];
    while (queue.length > 0) {
        const cur = queue.shift()!;
        const cur_hops = hops.get(cur) ?? 0;
        for (const next of graph.get(cur) ?? []) {
            if (hops.has(next)) continue;
            hops.set(next, cur_hops + 1);
            first.set(next, cur === start ? next : (first.get(cur) ?? next));
            queue.push(next);
        }
    }
    return { hops, first };
}

export function build_travel_table(manager: entity_manager_definition, champion_id?: string): travel_table_type {
    const graph = travel_neighbor_map(manager, champion_id);
    const hops = new Map<string, Map<string, number>>();
    const first_step = new Map<string, Map<string, string>>();
    for (const start of graph.keys()) {
        const reach = bfs_from(graph, start);
        hops.set(start, reach.hops);
        first_step.set(start, reach.first);
    }
    return { hops, first_step };
}

export function travel_hops(table: travel_table_type, from_id: string, to_id: string): number | null {
    if (from_id === to_id) return 0;
    const value = table.hops.get(from_id)?.get(to_id);
    return value == null ? null : value;
}

export function travel_first_step(table: travel_table_type, from_id: string, to_id: string): string | null {
    if (from_id === to_id) return from_id;
    return table.first_step.get(from_id)?.get(to_id) ?? null;
}
