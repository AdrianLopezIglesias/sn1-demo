import type { entity_type } from "../01_types/entity";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";

export const with_rts2_resource_chip =
    (resource_id: rts2_resource_id_type, source_id: number | null = null, amount = 1) =>
    (e: entity_type): entity_type => {
        e.components.rts2_resource_chip = {
            resource_id,
            amount,
            claimed_by: null,
            source_id,
        };
        return e;
    };
