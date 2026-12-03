import type { entity_type } from "../01_types/entity";
import type { board_game_champion_component_type } from "../01_types/components/board_game_champion_component";

export const with_board_game_champion =
    (champion: board_game_champion_component_type) =>
    (e: entity_type): entity_type => {
        e.components.board_game_champion = champion;
        return e;
    };
