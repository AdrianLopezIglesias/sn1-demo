import type { entity_type } from "../01_types/entity";
import type { board_game_combat_component_type } from "../01_types/components/board_game_combat_component";

export const with_board_game_combat =
    (combat: board_game_combat_component_type) =>
    (e: entity_type): entity_type => {
        e.components.board_game_combat = combat;
        return e;
    };
