import type { rts2_resource_id_type } from "../rts2/rts2_resource_id";

export type firm_shop_component_type = {
    buy_offers: {
        resource_id: rts2_resource_id_type;
        price: number;
        quantity: number;
        ticks_unfilled: number;
    }[];
    paid_prices: {
        resource_id: rts2_resource_id_type;
        price: number;
    }[];
    output_asks: {
        resource_id: rts2_resource_id_type;
        price: number;
    }[];
    last_produce_cost: {
        resource_id: rts2_resource_id_type;
        price: number;
    }[];
};
