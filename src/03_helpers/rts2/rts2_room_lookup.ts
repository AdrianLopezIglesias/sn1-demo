import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_chamber_section_type } from "../../01_types/components/board_game_section_component";

// Which room a point sits in, fast enough to ask for every cell a path search touches.
// Rooms never move, so each world's rooms are sorted once into a coarse grid of buckets;
// a question only checks the few rooms whose rectangles touch that point's bucket.

const bucket_size = 400;

type room_lookup_type = {
    manager: entity_manager_definition;
    buckets: Map<string, board_game_chamber_section_type[]>;
    by_id: Map<string, board_game_chamber_section_type>;
};

let lookup: room_lookup_type | null = null;

function bucket_key(bx: number, by: number): string {
    return `${bx},${by}`;
}

function build(manager: entity_manager_definition): room_lookup_type {
    const buckets = new Map<string, board_game_chamber_section_type[]>();
    const by_id = new Map<string, board_game_chamber_section_type>();
    for (const ent of manager.query(["board_game_section"])) {
        const section = ent.components.board_game_section!;
        if (section.kind !== "chamber") continue;
        by_id.set(section.section_id, section);
        for (const r of section.rects) {
            for (let bx = Math.floor(r.x / bucket_size); bx <= Math.floor((r.x + r.w) / bucket_size); bx++) {
                for (let by = Math.floor(r.y / bucket_size); by <= Math.floor((r.y + r.h) / bucket_size); by++) {
                    const key = bucket_key(bx, by);
                    const list = buckets.get(key);
                    if (list === undefined) buckets.set(key, [section]);
                    else if (!list.includes(section)) list.push(section);
                }
            }
        }
    }
    return { manager, buckets, by_id };
}

function ensure(manager: entity_manager_definition): room_lookup_type {
    // An empty lookup is built again: the rooms may not exist yet on the very first tick.
    if (lookup === null || lookup.manager !== manager || lookup.by_id.size === 0) lookup = build(manager);
    return lookup;
}

// The room a point stands in, or null outside every room (walls, doorways).
export function rts2_room_at(manager: entity_manager_definition, x: number, y: number): string | null {
    const sections = ensure(manager).buckets.get(bucket_key(Math.floor(x / bucket_size), Math.floor(y / bucket_size)));
    if (sections === undefined) return null;
    for (const section of sections) {
        for (const r of section.rects) {
            if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return section.section_id;
        }
    }
    return null;
}

export function rts2_room(manager: entity_manager_definition, room_id: string): board_game_chamber_section_type | undefined {
    return ensure(manager).by_id.get(room_id);
}

// Every room of the world.
export function rts2_rooms(manager: entity_manager_definition): board_game_chamber_section_type[] {
    return [...ensure(manager).by_id.values()];
}

// True when the world has rooms at all (a test world or another scene may have none).
export function rts2_has_rooms(manager: entity_manager_definition): boolean {
    return ensure(manager).by_id.size > 0;
}

// The middle of the map: the middle of the box around every room. Null in a world without rooms.
// Worked out once per room lookup: rooms never move, and every explore price asks for it.
const map_centers = new WeakMap<room_lookup_type, { x: number; y: number } | null>();
export function rts2_map_center(manager: entity_manager_definition): { x: number; y: number } | null {
    const lookup = ensure(manager);
    if (map_centers.has(lookup)) return map_centers.get(lookup)!;
    const center = map_center_of([...lookup.by_id.values()]);
    map_centers.set(lookup, center);
    return center;
}

function map_center_of(rooms: board_game_chamber_section_type[]): { x: number; y: number } | null {
    if (rooms.length === 0) return null;
    let left = Number.POSITIVE_INFINITY;
    let top = Number.POSITIVE_INFINITY;
    let right = Number.NEGATIVE_INFINITY;
    let bottom = Number.NEGATIVE_INFINITY;
    for (const room of rooms) {
        for (const r of room.rects) {
            left = Math.min(left, r.x);
            top = Math.min(top, r.y);
            right = Math.max(right, r.x + r.w);
            bottom = Math.max(bottom, r.y + r.h);
        }
    }
    return { x: (left + right) / 2, y: (top + bottom) / 2 };
}
