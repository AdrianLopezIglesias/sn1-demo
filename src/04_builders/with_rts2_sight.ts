import type { entity_type } from "../01_types/entity";

// A worker starts knowing no room; the sight system adds the room she stands in on her first tick.
export const with_rts2_sight =
    () =>
    (e: entity_type): entity_type => {
        e.components.rts2_sight = { known_rooms: {} };
        return e;
    };
