import type { entity_type } from "../01_types/entity";

export const with_sticky =
    (stuck_to_id: number, offset_x: number = 0, offset_y: number = 0) =>
    (e: entity_type): entity_type => {
        e.components.sticky = { stuck_to_id, offset_x, offset_y };
        return e;
    };
