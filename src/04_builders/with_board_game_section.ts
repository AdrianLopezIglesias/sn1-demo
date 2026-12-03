import type { entity_type } from "../01_types/entity";
import type {
    board_game_section_component_type,
    chamber_rect_type,
    chamber_role_type,
} from "../01_types/components/board_game_section_component";
import type { board_game_portal_color_type, board_game_section_type } from "../01_types/boardgame/board_game_types";
import type { room_dressing_type, room_theme_id_type } from "../01_types/boardgame/room_theme_types";

export const with_board_game_section =
    (section: board_game_section_component_type) =>
    (e: entity_type): entity_type => {
        e.components.board_game_section = section;
        return e;
    };

export const with_board_game_box_section = (
    section_id: string,
    section_type: board_game_section_type,
    center_x: number,
    center_y: number,
    width: number,
    height: number = width,
) =>
    with_board_game_section({
        kind: "box",
        section_id,
        section_type,
        center: { x: center_x, y: center_y },
        size: height,
        width,
        height,
    });

export const with_board_game_voronoi_section = (
    section_id: string,
    section_type: board_game_section_type,
    site_x: number,
    site_y: number,
    board_center_x: number,
    board_center_y: number,
    board_width: number,
    board_height: number,
    neighbor_section_ids: string[] = [],
) =>
    with_board_game_section({
        kind: "voronoi",
        section_id,
        section_type,
        center: { x: site_x, y: site_y },
        board_center: { x: board_center_x, y: board_center_y },
        board_width,
        board_height,
        neighbor_section_ids: [...neighbor_section_ids],
    });

export const with_board_game_slot_section = (
    section_id: string,
    section_type: board_game_section_type,
    center_x: number,
    center_y: number,
    radius: number,
    neighbor_section_ids: string[],
) =>
    with_board_game_section({
        kind: "slot",
        section_id,
        section_type,
        center: { x: center_x, y: center_y },
        radius,
        neighbor_section_ids: [...neighbor_section_ids],
    });

export const with_board_game_chamber_section = (
    section_id: string,
    section_type: board_game_section_type,
    chamber_role: chamber_role_type,
    center_x: number,
    center_y: number,
    rects: chamber_rect_type[],
    neighbor_section_ids: string[],
    portal_color?: board_game_portal_color_type,
    theme_id?: room_theme_id_type,
    dressing?: room_dressing_type,
) =>
    with_board_game_section({
        kind: "chamber",
        section_id,
        section_type,
        chamber_role,
        center: { x: center_x, y: center_y },
        rects: rects.map((r) => ({ ...r })),
        neighbor_section_ids: [...neighbor_section_ids],
        portal_color,
        theme_id,
        dressing,
    });
