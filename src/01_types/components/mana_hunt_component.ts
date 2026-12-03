import type { board_game_mana_color_type } from "../boardgame/board_game_combat_types";

export type mana_hunt_component_type = {
    base_id: number | null;
    exploration_range: number;
    color_rank: board_game_mana_color_type[];
};
