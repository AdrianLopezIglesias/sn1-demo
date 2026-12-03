import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import type { board_game_combat_component_type } from "../../01_types/components/board_game_combat_component";
import { find_champion } from "./get_board_game_combat";
import { get_match_flow } from "./match_flow";
import { board_game_mana_colors } from "./mana_colors";

export function active_champion(manager: entity_manager_definition): board_game_champion_component_type | undefined {
    const flow = get_match_flow(manager);
    if (!flow?.active_marker_piece_id) return undefined;
    const piece = manager.get(flow.active_marker_piece_id)?.components.board_game_piece;
    if (!piece?.champion_id) return undefined;
    return find_champion(manager, piece.champion_id);
}

export function ensure_selected_mana(champ: board_game_champion_component_type, combat: board_game_combat_component_type): void {
    const current = combat.selected_mana_color;
    if (current && (champ.mana[current] ?? 0) > 0) return;
    combat.selected_mana_color = board_game_mana_colors.find((color) => (champ.mana[color] ?? 0) > 0) ?? null;
}
