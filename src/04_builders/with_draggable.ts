import { type entity_type } from "../01_types/entity";

export const with_draggable =
    () =>
    (e: entity_type): entity_type => {
        e.components.draggable = {
            is_dragged: false,
            initial_x: 0,
            initial_y: 0,
            offset_x: 0,
            offset_y: 0,
        };
        return e;
    };
