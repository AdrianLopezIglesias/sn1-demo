import type { entity_type } from "../01_types/entity";
import type { board_view_component_type } from "../01_types/components/board_view_component";

export const with_board_view =
    (board_view: board_view_component_type) =>
    (e: entity_type): entity_type => {
        e.components.board_view = board_view;
        return e;
    };
