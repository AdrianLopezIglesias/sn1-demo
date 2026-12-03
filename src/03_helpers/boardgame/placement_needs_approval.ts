import type { board_game_piece_type, board_game_section_type } from "../../01_types/boardgame/board_game_types";

/**
 * Champion markers place without opponent approval in this slice.
 * (Legacy path kept for other piece types if needed.)
 */
export function placement_needs_approval(
    _from_section_type: board_game_section_type,
    _to_section_type: board_game_section_type,
    piece_type?: board_game_piece_type,
): boolean {
    if (piece_type === "champion_marker") return false;
    return false;
}
