import type { board_game_mana_color_type } from "../boardgame/board_game_combat_types";
import type { rts2_resource_id_type } from "../rts2/rts2_resource_id";

export type mana_component_type = Record<board_game_mana_color_type, number> &
    Partial<Record<rts2_resource_id_type, number>> & {
        maximum: number;
    };
