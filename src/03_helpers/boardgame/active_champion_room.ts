import type { room_theme_id_type } from "../../01_types/boardgame/room_theme_types";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { get_match_flow } from "./match_flow";

export type active_champion_room_type = {
    section_id: string;
    theme_id: room_theme_id_type;
};

export function active_champion_room(manager: entity_manager_definition): active_champion_room_type | null {
    const flow = get_match_flow(manager);
    if (!flow?.active_marker_piece_id) return null;
    const piece = manager.get(flow.active_marker_piece_id)?.components.board_game_piece;
    if (!piece) return null;
    for (const e of manager.query(["board_game_section"])) {
        const section = e.components.board_game_section!;
        if (section.kind !== "chamber") continue;
        if (section.section_id !== piece.section_id) continue;
        const theme_id = section.theme_id ?? section.dressing?.theme_id;
        if (!theme_id) return null;
        return { section_id: section.section_id, theme_id };
    }
    return null;
}
