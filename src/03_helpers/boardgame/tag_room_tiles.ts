import type { chamber_rect_type } from "../../01_types/components/board_game_section_component";
import { empty_edge_mask, type edge_mask_type, type room_tile_tag_type } from "../../01_types/boardgame/room_theme_types";

export type tagged_room_tile_type = {
    gx: number;
    gy: number;
    tag: room_tile_tag_type;
};

export type room_tag_input_type = {
    rect: chamber_rect_type;
    unit_px: number;
    neighbor_rects: chamber_rect_type[];
};

function clone_mask(mask: edge_mask_type = empty_edge_mask): edge_mask_type {
    return { n: mask.n, e: mask.e, s: mask.s, w: mask.w };
}

function y_overlap(a: chamber_rect_type, b: chamber_rect_type): { lo: number; hi: number } | null {
    const lo = Math.max(a.y, b.y);
    const hi = Math.min(a.y + a.h, b.y + b.h);
    if (hi - lo <= 1) return null;
    return { lo, hi };
}

function x_overlap(a: chamber_rect_type, b: chamber_rect_type): { lo: number; hi: number } | null {
    const lo = Math.max(a.x, b.x);
    const hi = Math.min(a.x + a.w, b.x + b.w);
    if (hi - lo <= 1) return null;
    return { lo, hi };
}

function clamp_int(n: number, lo: number, hi: number): number {
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
}

function pick_index(span_lo: number, span_hi: number, origin: number, unit: number, count: number): number {
    const mid = (span_lo + span_hi) / 2;
    const i0 = clamp_int(Math.floor((span_lo - origin) / unit), 0, count - 1);
    const i1 = clamp_int(Math.ceil((span_hi - origin) / unit) - 1, 0, count - 1);
    const mid_i = clamp_int(Math.floor((mid - origin) / unit), i0, i1);
    return mid_i;
}

export function tag_room_tiles(input: room_tag_input_type): {
    cols: number;
    rows: number;
    tiles: tagged_room_tile_type[];
} {
    const { rect, unit_px, neighbor_rects } = input;
    const unit = Math.max(1, unit_px);
    const cols = Math.max(1, Math.round(rect.w / unit));
    const rows = Math.max(1, Math.round(rect.h / unit));
    const doors: edge_mask_type[][] = [];
    for (let gy = 0; gy < rows; gy++) {
        doors[gy] = [];
        for (let gx = 0; gx < cols; gx++) doors[gy][gx] = clone_mask();
    }

    for (const other of neighbor_rects) {
        const y_span = y_overlap(rect, other);
        const x_span = x_overlap(rect, other);
        if (Math.abs(rect.x + rect.w - other.x) <= 1 && y_span) {
            const gy = pick_index(y_span.lo, y_span.hi, rect.y, unit, rows);
            doors[gy][cols - 1].e = 1;
        }
        if (Math.abs(other.x + other.w - rect.x) <= 1 && y_span) {
            const gy = pick_index(y_span.lo, y_span.hi, rect.y, unit, rows);
            doors[gy][0].w = 1;
        }
        if (Math.abs(rect.y + rect.h - other.y) <= 1 && x_span) {
            const gx = pick_index(x_span.lo, x_span.hi, rect.x, unit, cols);
            doors[rows - 1][gx].s = 1;
        }
        if (Math.abs(other.y + other.h - rect.y) <= 1 && x_span) {
            const gx = pick_index(x_span.lo, x_span.hi, rect.x, unit, cols);
            doors[0][gx].n = 1;
        }
    }

    const tiles: tagged_room_tile_type[] = [];
    for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
            const door = doors[gy][gx];
            const wall = clone_mask();
            if (gy === 0 && door.n === 0) wall.n = 1;
            if (gx === cols - 1 && door.e === 0) wall.e = 1;
            if (gy === rows - 1 && door.s === 0) wall.s = 1;
            if (gx === 0 && door.w === 0) wall.w = 1;
            tiles.push({ gx, gy, tag: { wall, door } });
        }
    }
    return { cols, rows, tiles };
}
