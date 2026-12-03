import type { rts2_resource_id_type } from "./rts2_resource_id";

export type desire_source_type = "self" | "director" | "user";

export type job_beneficiary_id_type = number | "best_transformer" | "best_base";

export type desire_seed_type = {
    resource_ids: rts2_resource_id_type[];
    quantity: number;
    priority: number;
};

export type job_desire_type = {
    beneficiary_id: job_beneficiary_id_type;
    resource_ids: rts2_resource_id_type[];
    quantity: number;
    priority: number;
};

export type desire_row_type = {
    beneficiary_id: number;
    resource_ids: rts2_resource_id_type[];
    quantity: number;
    priority: number;
    source: desire_source_type;
};

export type desire_table_type = desire_row_type[];

export type desire_pick_plan_type = {
    amount: number;
    priority: number;
};
