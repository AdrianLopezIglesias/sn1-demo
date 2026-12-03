import type { entity_type } from "../01_types/entity";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";

export const with_mana_chip =
    (color: board_game_mana_color_type, source_id: number | null = null, amount = 1) =>
    (e: entity_type): entity_type => {
        e.components.mana_chip = { color, amount, claimed_by: null, source_id };
        return e;
    };
