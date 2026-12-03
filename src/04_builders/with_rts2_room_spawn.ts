import type { entity_type } from "../01_types/entity";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";

export const with_rts2_room_spawn =
    (weights: Record<rts2_resource_id_type, number>) =>
    (e: entity_type): entity_type => {
        e.components.rts2_room_spawn = { weights: { ...weights } };
        return e;
    };
