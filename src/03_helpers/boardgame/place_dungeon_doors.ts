import type { rng_definition } from "../../02_engine/rng";
import type { dungeon_door_type } from "../../01_types/boardgame/dungeon_door_types";
import { gold_key_id } from "../../01_types/boardgame/dungeon_door_types";
import { chamber_hop_distance } from "./portal_travel";
import type { portal_graph_room_type } from "./portal_travel";

export type placed_dungeon_door_type = {
    door: dungeon_door_type;
    key_section_id: string;
};

function pick_key_room(rooms: readonly portal_graph_room_type[], locked_id: string, start_room_id: string, taken: Set<string>): string {
    let best: { id: string; hops: number } | null = null;
    for (const room of rooms) {
        if (room.section_id === start_room_id) continue;
        if (room.section_id === locked_id) continue;
        if (taken.has(room.section_id)) continue;
        const hops = chamber_hop_distance(rooms, room.section_id, locked_id) ?? 0;
        if (!best || hops > best.hops) best = { id: room.section_id, hops };
    }
    if (best) return best.id;
    const fallback = rooms.find(
        (room) => room.section_id !== start_room_id && room.section_id !== locked_id && !taken.has(room.section_id),
    );
    return fallback?.section_id ?? start_room_id;
}

export function place_dungeon_doors(
    rooms: readonly portal_graph_room_type[],
    start_room_id: string,
    rng: rng_definition,
    door_count: number,
): placed_dungeon_door_type[] {
    const want = Math.max(0, Math.min(door_count, 2));
    if (want === 0 || rooms.length < 3) return [];
    const candidates = rooms.filter((room) => room.section_id !== start_room_id);
    const order = candidates.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = order[i];
        order[i] = order[j];
        order[j] = tmp;
    }
    const locked = new Set<string>();
    const key_rooms = new Set<string>();
    const placed: placed_dungeon_door_type[] = [];
    for (const i of order) {
        if (placed.length >= want) break;
        const room = candidates[i];
        if (locked.has(room.section_id)) continue;
        const key_section_id = pick_key_room(rooms, room.section_id, start_room_id, new Set([...locked, ...key_rooms]));
        if (key_section_id === room.section_id) continue;
        locked.add(room.section_id);
        key_rooms.add(key_section_id);
        placed.push({
            door: { section_id: room.section_id, key_id: gold_key_id },
            key_section_id,
        });
    }
    return placed;
}
