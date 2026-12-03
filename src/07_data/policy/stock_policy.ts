import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";

export type rts2_stock_policy_type = {
    minimum_to_keep: Partial<Record<rts2_resource_id_type, number>>;
    required_pickup: Partial<Record<rts2_resource_id_type, number>>;
    panic: Partial<Record<rts2_resource_id_type, number>>;
};

export const rts2_consume: Record<identity_id_type, Partial<Record<rts2_resource_id_type, number>>> = {
    civilian: {},
    soldier: {},
    tank: {},
};

export const rts2_policy: Record<identity_id_type, rts2_stock_policy_type> = {
    civilian: {
        minimum_to_keep: {
            sun: 12,
            breeze: 0,
            fun: 0,
            coffee_beverage: 2,
            sassy: 2,
            coffee: 0,
            water: 0,
            mug: 0,
            heat: 0,
            hot_water: 0,
        },
        required_pickup: { sun: 6 },
        panic: { sun: 12, coffee: 1 },
    },
    soldier: {
        minimum_to_keep: {},
        required_pickup: {},
        panic: {},
    },
    tank: {
        minimum_to_keep: {},
        required_pickup: {},
        panic: {},
    },
};
