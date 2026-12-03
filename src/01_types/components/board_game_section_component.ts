import type { board_game_portal_color_type, board_game_section_type } from "../boardgame/board_game_types";
import type { room_dressing_type, room_theme_id_type } from "../boardgame/room_theme_types";

export type board_game_box_section_type = {
    kind: "box";
    section_id: string;
    section_type: board_game_section_type;
    center: { x: number; y: number };
    size: number;
    width?: number;
    height?: number;
};

export type board_game_voronoi_section_type = {
    kind: "voronoi";
    section_id: string;
    section_type: board_game_section_type;
    center: { x: number; y: number };
    board_center: { x: number; y: number };
    board_width: number;
    board_height: number;
    /** Adjacent board_cell section ids. */
    neighbor_section_ids?: string[];
};

export type board_game_slot_section_type = {
    kind: "slot";
    section_id: string;
    section_type: board_game_section_type;
    /** Circle center (merged clusters use covering circle center). */
    center: { x: number; y: number };
    /** Circle radius (merged clusters grow to cover all hubs). */
    radius: number;
    /** Union of Voronoi cells touched by the merged cluster. */
    neighbor_section_ids: string[];
};

export type chamber_role_type = "room" | "pipe";

export type chamber_rect_type = {
    x: number;
    y: number;
    w: number;
    h: number;
};

export type board_game_chamber_section_type = {
    kind: "chamber";
    section_id: string;
    section_type: board_game_section_type;
    chamber_role: chamber_role_type;
    center: { x: number; y: number };
    rects: chamber_rect_type[];
    neighbor_section_ids: string[];
    portal_color?: board_game_portal_color_type;
    theme_id?: room_theme_id_type;
    dressing?: room_dressing_type;
};

export type board_game_section_component_type =
    board_game_box_section_type | board_game_voronoi_section_type | board_game_slot_section_type | board_game_chamber_section_type;
