import type {
    board_game_mana_color_type,
    board_game_pending_cast_type,
    board_game_pending_transfer_type,
} from "../boardgame/board_game_combat_types";
import type { observed_entity_type } from "../boardgame/observed_entity";

export type board_game_combat_component_type = {
    player_life: Record<string, number>;
    player_life_max: number;
    winner_player_id: string | null;
    status_text: string;
    pending_cast: board_game_pending_cast_type | null;
    pending_transfer: board_game_pending_transfer_type | null;
    player_boxes: Record<string, { x: number; y: number; w: number; h: number }>;
    resource_spawn_weights: Record<board_game_mana_color_type, number>;
    turn_clock: number;
    needs_cast_check_champion_id: string | null;
    selected_mana_color: board_game_mana_color_type | null;
    observed_entity: observed_entity_type | null;
};
