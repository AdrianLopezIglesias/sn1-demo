import type { entity_type } from "../01_types/entity";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";

export const with_mana_hunt =
    (base_id: number | null, color_rank: board_game_mana_color_type[], exploration_range: number) =>
    (e: entity_type): entity_type => {
        e.components.mana_hunt = {
            base_id,
            exploration_range,
            color_rank: [...color_rank],
        };
        return e;
    };
