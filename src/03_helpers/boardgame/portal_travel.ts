import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_portal_color_type } from "../../01_types/boardgame/board_game_types";

export type portal_graph_room_type = {
    section_id: string;
    neighbor_section_ids: string[];
};

export function chamber_hop_distance(rooms: readonly portal_graph_room_type[], from_id: string, to_id: string): number | null {
    if (from_id === to_id) return 0;
    const neighbors = new Map<string, string[]>();
    for (const room of rooms) {
        neighbors.set(room.section_id, room.neighbor_section_ids);
    }
    const seen = new Set<string>([from_id]);
    const queue: { id: string; hops: number }[] = [{ id: from_id, hops: 0 }];
    while (queue.length > 0) {
        const cur = queue.shift()!;
        for (const next of neighbors.get(cur.id) ?? []) {
            if (seen.has(next)) continue;
            if (next === to_id) return cur.hops + 1;
            seen.add(next);
            queue.push({ id: next, hops: cur.hops + 1 });
        }
    }
    return null;
}

export function hops_are_far_enough(hops: number | null, min_hops: number): boolean {
    return hops === null || hops >= min_hops;
}

export function portal_color_of_section(manager: entity_manager_definition, section_id: string): board_game_portal_color_type | undefined {
    for (const e of manager.query(["board_game_section"])) {
        const s = e.components.board_game_section!;
        if (s.section_id !== section_id) continue;
        if (s.kind !== "chamber") return undefined;
        return s.portal_color;
    }
    return undefined;
}

export function portal_destinations(manager: entity_manager_definition, section_id: string): string[] {
    const color = portal_color_of_section(manager, section_id);
    if (!color) return [];
    const dests: string[] = [];
    for (const e of manager.query(["board_game_section"])) {
        const s = e.components.board_game_section!;
        if (s.kind !== "chamber") continue;
        if (s.section_id === section_id) continue;
        if (s.portal_color === color) dests.push(s.section_id);
    }
    return dests;
}
