import type { rts2_resource_id_type } from "./rts2_resource_id";

export type resource_ledger_entry_type = {
    resource_id: rts2_resource_id_type;
    quantity: number;
};

export type resource_ledger_type = readonly resource_ledger_entry_type[];

export type resource_split_type = {
    worker_keep: number;
    reserve_keep: number;
};

export type resource_held_delta_type = {
    worker_keep: number;
    reserve_keep: number;
    pick_quantity: number;
    drop_quantity: number;
};
