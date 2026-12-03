import type { entity_type } from "../01_types/entity";
import { empty_board_game_mana } from "../03_helpers/boardgame/mana_colors";

export const with_mana =
    (maximum: number = 2) =>
    (e: entity_type): entity_type => {
        e.components.mana = { ...empty_board_game_mana(), maximum };
        return e;
    };
