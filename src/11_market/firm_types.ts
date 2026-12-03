import { market_deny_reason, market_side } from "./types";
import type { market_resource_id_type, operations_ledger_type } from "./types";

export { market_deny_reason, market_side };
export type { market_resource_id_type, operations_ledger_type };

export enum firm_actor_kind {
    shop = "shop",
    worker = "worker",
}

export enum firm_good {
    sun = "sun",
    coffee = "coffee",
    mug = "mug",
    hot_water = "hot_water",
    coffee_beverage = "coffee_beverage",
    breeze = "breeze",
    fun = "fun",
    sassy = "sassy",
}

export const firm_starting_shop_credits = 10;
export const firm_starting_worker_credits = 0;
export const firm_placeholder_price = 1;
export const firm_consolidation_operations = 8;
export const firm_anxiety_ticks = 10;
export const firm_anxiety_bump = 1.1;
export const firm_uncertain_quantity = 1;

export type firm_recipe_type = {
    output_id: market_resource_id_type;
    ingredients: { resource_id: market_resource_id_type; quantity: number }[];
};

export type firm_buy_offer_type = {
    resource_id: market_resource_id_type;
    price: number;
    quantity: number;
    ticks_unfilled: number;
};

export type firm_paid_price_type = {
    resource_id: market_resource_id_type;
    price: number;
};

export type firm_output_ask_type = {
    resource_id: market_resource_id_type;
    price: number;
};

export type firm_actor_type = {
    id: number;
    kind: firm_actor_kind;
    credits: number;
    stocks: { resource_id: market_resource_id_type; quantity: number }[];
    buy_offers: firm_buy_offer_type[];
    paid_prices: firm_paid_price_type[];
    output_asks: firm_output_ask_type[];
    last_produce_cost: firm_output_ask_type[];
};

export type firm_world_type = {
    actors: firm_actor_type[];
    operations_ledger: operations_ledger_type;
};

export type firm_fill_type = {
    moved: boolean;
    deny_reason: market_deny_reason;
    snapped_price: number;
};

export type firm_produce_type = {
    produced: boolean;
    deny_reason: market_deny_reason;
    cost: number;
};
