import type { rts2_resource_id_type } from "../rts2/rts2_resource_id";

export type rts2_generator_kind_type = "slow" | "fast" | "medium";

export type rts2_mana_generator_component_type = {
    resource_id: rts2_resource_id_type;
    kind: rts2_generator_kind_type;
    spawn_rate_hours: number;
    max_storage: number;
    spawn_quantity: number;
    spawn_progress: number;
    stored: number;
};
