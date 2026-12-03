import type { market_resource_id_type } from "./types";

export type { market_resource_id_type };

export const established_enough = 0.8;
export const slightly_consolidated = 0.5;

export type worker_need_row_type = {
    resource_id: market_resource_id_type;
    need_weight: number;
};

export type shop_sell_bid_type = {
    resource_id: market_resource_id_type;
    price: number;
    established_price: number;
};

export type worker_price_memory_type = {
    resource_id: market_resource_id_type;
    last_consolidated_price: number;
    established_price: number;
};

export type scored_buy_choice_type = {
    resource_id: market_resource_id_type;
    price: number;
    established_price: number;
    need_score: number;
    bid_score: number;
    take_score: number;
};

export type worker_buy_basket_type = {
    perceived_wealth: number;
    scored_choices: scored_buy_choice_type[];
    accepted_resource_ids: market_resource_id_type[];
};
