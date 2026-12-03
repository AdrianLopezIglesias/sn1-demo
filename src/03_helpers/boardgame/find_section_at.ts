import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_section_component_type } from "../../01_types/components/board_game_section_component";
import { nearest_site_index, point_in_circle, point_in_rect, type vec2_type } from "./voronoi";
import { point_hits_walkable_section } from "./board_cells";

/**
 * Drop target under a point.
 * Settlement slots win first (nearest circle).
 * Then box sections. Then Voronoi cell by nearest site inside board.
 */
export function find_section_at(manager: entity_manager_definition, x: number, y: number): string | null {
    const sections = manager.query(["board_game_section"]).map((e) => e.components.board_game_section!);

    let best_slot_id: string | null = null;
    let best_slot_dist = Infinity;
    for (const s of sections) {
        if (s.kind !== "slot") continue;
        if (!point_in_circle(x, y, s.center, s.radius)) continue;
        const d = Math.hypot(x - s.center.x, y - s.center.y);
        if (d < best_slot_dist) {
            best_slot_dist = d;
            best_slot_id = s.section_id;
        }
    }
    if (best_slot_id) return best_slot_id;

    for (const s of sections) {
        if (s.kind === "box") {
            const w = s.width ?? s.size;
            const h = s.height ?? s.size;
            if (point_in_rect(x, y, s.center, w, h)) return s.section_id;
        }
    }

    let best_chamber_id: string | null = null;
    let best_chamber_area = Infinity;
    for (const s of sections) {
        if (s.kind !== "chamber") continue;
        if (!point_hits_walkable_section(s, x, y)) continue;
        const area = s.rects.reduce((sum, r) => sum + r.w * r.h, 0);
        if (area < best_chamber_area) {
            best_chamber_area = area;
            best_chamber_id = s.section_id;
        }
    }
    if (best_chamber_id) return best_chamber_id;

    const boards = group_voronoi_boards(sections);
    for (const board of boards) {
        if (!point_in_rect(x, y, board.board_center, board.board_width, board.board_height)) {
            continue;
        }
        const idx = nearest_site_index(x, y, board.sites);
        return board.section_ids[idx];
    }

    return null;
}

type voronoi_board_type = {
    key: string;
    board_center: vec2_type;
    board_width: number;
    board_height: number;
    sites: vec2_type[];
    section_ids: string[];
};

function group_voronoi_boards(sections: board_game_section_component_type[]): voronoi_board_type[] {
    const map = new Map<string, voronoi_board_type>();
    for (const s of sections) {
        if (s.kind !== "voronoi") continue;
        const key = `${s.board_center.x},${s.board_center.y},${s.board_width}x${s.board_height}`;
        let board = map.get(key);
        if (!board) {
            board = {
                key,
                board_center: s.board_center,
                board_width: s.board_width,
                board_height: s.board_height,
                sites: [],
                section_ids: [],
            };
            map.set(key, board);
        }
        board.sites.push(s.center);
        board.section_ids.push(s.section_id);
    }
    return [...map.values()];
}
