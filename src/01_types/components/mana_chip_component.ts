import type { board_game_mana_color_type } from "../boardgame/board_game_combat_types";

export type mana_chip_component_type = {
    color: board_game_mana_color_type;
    amount: number;
    claimed_by: number | null;
    source_id: number | null;
};
