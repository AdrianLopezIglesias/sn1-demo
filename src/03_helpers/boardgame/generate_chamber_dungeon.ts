import type { chamber_rect_type } from "../../01_types/components/board_game_section_component";
import type { dungeon_passage_type } from "../../01_types/components/dungeon_passages_component";
import type { rng_definition } from "../../02_engine/rng";

export type generated_chamber_type = {
    section_id: string;
    chamber_role: "room";
    rects: chamber_rect_type[];
    center: { x: number; y: number };
    neighbor_section_ids: string[];
    unit_w: number;
    unit_h: number;
};

export type chamber_dungeon_type = {
    chambers: generated_chamber_type[];
    passages: dungeon_passage_type[];
    start_room_id: string;
};

type grid_room_type = {
    section_id: string;
    gx: number;
    gy: number;
    nw: number;
    nh: number;
};

const axis_units = [2, 3, 4, 5] as const;
const default_unit_px = 40;
const default_max_rooms = 512;
const default_place_tries = 2000;
const main_min_links = 3;

function overlaps(a: grid_room_type, b: grid_room_type): boolean {
    return a.gx < b.gx + b.nw && a.gx + a.nw > b.gx && a.gy < b.gy + b.nh && a.gy + a.nh > b.gy;
}

function touches(a: grid_room_type, b: grid_room_type): boolean {
    const y_overlap = Math.min(a.gy + a.nh, b.gy + b.nh) - Math.max(a.gy, b.gy);
    const x_overlap = Math.min(a.gx + a.nw, b.gx + b.nw) - Math.max(a.gx, b.gx);
    if (a.gx + a.nw === b.gx || b.gx + b.nw === a.gx) return y_overlap > 0;
    if (a.gy + a.nh === b.gy || b.gy + b.nh === a.gy) return x_overlap > 0;
    return false;
}

function in_bounds(room: grid_room_type, cols: number, rows: number): boolean {
    return room.gx >= 0 && room.gy >= 0 && room.gx + room.nw <= cols && room.gy + room.nh <= rows;
}

function random_axis(rng: rng_definition): number {
    return axis_units[rng.generate_int(0, axis_units.length - 1)];
}

function random_size(rng: rng_definition): { nw: number; nh: number } {
    return {
        nw: random_axis(rng),
        nh: random_axis(rng),
    };
}

function random_square(rng: rng_definition): number {
    return random_axis(rng);
}

function try_place(
    rng: rng_definition,
    rooms: grid_room_type[],
    cols: number,
    rows: number,
    must_touch: grid_room_type | null,
    tries: number,
): grid_room_type | null {
    for (let i = 0; i < tries; i++) {
        const size = random_size(rng);
        const gx = rng.generate_int(0, cols - size.nw);
        const gy = rng.generate_int(0, rows - size.nh);
        const next: grid_room_type = {
            section_id: `room_${rooms.length}`,
            gx,
            gy,
            nw: size.nw,
            nh: size.nh,
        };
        if (!in_bounds(next, cols, rows)) continue;
        if (rooms.some((r) => overlaps(next, r))) continue;
        if (must_touch) {
            if (!touches(next, must_touch)) continue;
        } else if (!rooms.some((r) => touches(next, r))) {
            continue;
        }
        return next;
    }
    return null;
}

function neighbors_of(room: grid_room_type, rooms: grid_room_type[]): string[] {
    const ids: string[] = [];
    for (const other of rooms) {
        if (other.section_id === room.section_id) continue;
        if (touches(room, other)) ids.push(other.section_id);
    }
    return ids;
}

function to_dungeon(
    rooms: grid_room_type[],
    origin_x: number,
    origin_y: number,
    unit: number,
    start_room_id: string,
): chamber_dungeon_type {
    const chambers: generated_chamber_type[] = rooms.map((room) => {
        const rect = {
            x: origin_x + room.gx * unit,
            y: origin_y + room.gy * unit,
            w: room.nw * unit,
            h: room.nh * unit,
        };
        return {
            section_id: room.section_id,
            chamber_role: "room",
            rects: [rect],
            center: { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 },
            neighbor_section_ids: neighbors_of(room, rooms),
            unit_w: room.nw,
            unit_h: room.nh,
        };
    });
    return { chambers, passages: [], start_room_id };
}

function build_layout(
    rng: rng_definition,
    board_center: { x: number; y: number },
    board_w: number,
    board_h: number,
    max_rooms: number,
    unit: number,
    place_tries: number,
): chamber_dungeon_type | null {
    const cols = Math.max(12, Math.floor(board_w / unit));
    const rows = Math.max(10, Math.floor(board_h / unit));
    const origin_x = board_center.x - (cols * unit) / 2;
    const origin_y = board_center.y - (rows * unit) / 2;
    rng.generate();
    const side = random_square(rng);
    const main: grid_room_type = {
        section_id: "room_0",
        gx: Math.floor((cols - side) / 2),
        gy: Math.floor((rows - side) / 2),
        nw: side,
        nh: side,
    };
    const rooms: grid_room_type[] = [main];

    while (rooms.length < 1 + main_min_links) {
        const next = try_place(rng, rooms, cols, rows, main, place_tries);
        if (!next) return null;
        rooms.push(next);
    }

    while (rooms.length < max_rooms) {
        const next = try_place(rng, rooms, cols, rows, null, place_tries);
        if (!next) break;
        rooms.push(next);
    }

    if (neighbors_of(main, rooms).length < main_min_links) return null;
    return to_dungeon(rooms, origin_x, origin_y, unit, main.section_id);
}

export function generate_chamber_dungeon(
    rng: rng_definition,
    board_center: { x: number; y: number },
    board_w: number,
    board_h: number,
    room_count: number,
    unit_px = default_unit_px,
): chamber_dungeon_type {
    const max_rooms = Math.max(4, Math.min(default_max_rooms, room_count));
    const unit = Math.max(24, unit_px);
    for (let attempt = 0; attempt < 24; attempt++) {
        const dungeon = build_layout(rng, board_center, board_w, board_h, max_rooms, unit, default_place_tries);
        if (dungeon) return dungeon;
    }
    return fallback_dungeon(board_center, unit);
}

function fallback_dungeon(board_center: { x: number; y: number }, unit: number): chamber_dungeon_type {
    const origin_x = board_center.x - 6 * unit;
    const origin_y = board_center.y - 6 * unit;
    const rooms: grid_room_type[] = [
        { section_id: "room_0", gx: 4, gy: 4, nw: 3, nh: 3 },
        { section_id: "room_1", gx: 7, gy: 4, nw: 2, nh: 4 },
        { section_id: "room_2", gx: 2, gy: 3, nw: 2, nh: 3 },
        { section_id: "room_3", gx: 4, gy: 7, nw: 4, nh: 2 },
    ];
    return to_dungeon(rooms, origin_x, origin_y, unit, "room_0");
}
