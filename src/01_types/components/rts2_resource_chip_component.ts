import type { rts2_resource_id_type } from "../rts2/rts2_resource_id";

export type rts2_resource_chip_component_type = {
    resource_id: rts2_resource_id_type;
    amount: number;
    claimed_by: number | null;
    source_id: number | null;
};
