import { test } from "node:test";
import { equal } from "node:assert/strict";
import { marketv2 } from "../../../11_market/v2";
import type { currency_weight_type, market_operation_type, product_weight_type } from "../../../11_market/v2";
import {
  range_natural_1_to_100,
  range_rational_1_to_1000,
} from "../../../03_helpers/ranges/v2";

const club_ledger = "club_ledger";
const friends_book = "friends_book";
const street = "street";
const alley = "alley";
const coffee = "coffee";
const mug = "mug";
const sun = "sun";
const sassy = "sassy";
const breeze = "breeze";
const tea = "tea";
const fun = "fun";
const exclusive_g = "exclusive_g";
const bridge_e = "bridge_e";
const shared_f = "shared_f";
const shared_h = "shared_h";
const worker = "worker";
const shop = "shop";
const shop_b = "shop_b";

function pending_listing(market_id: string, resource_id: string, price: number, offerer_actor_id: string, emitted_at: number = 0): market_operation_type {
    return {
        market_id,
        resource_id,
        price: range_rational_1_to_1000(price),
        offerer_actor_id,
        status: "pending",
        counterpart_actor_id: null,
        emitted_at,
        consumated_at: null,
        expired_at: null,
    };
}

function filled_sale(
    market_id: string,
    resource_id: string,
    price: number,
    offerer_actor_id: string,
    counterpart_actor_id: string,
    consumated_tick: number,
): market_operation_type {
    return {
        market_id,
        resource_id,
        price: range_rational_1_to_1000(price),
        offerer_actor_id,
        status: "consumated",
        counterpart_actor_id,
        emitted_at: consumated_tick - 1,
        consumated_at: consumated_tick,
        expired_at: null,
    };
}

function expired_listing(
    market_id: string,
    resource_id: string,
    price: number,
    offerer_actor_id: string,
    expired_tick: number,
): market_operation_type {
    return {
        market_id,
        resource_id,
        price: range_rational_1_to_1000(price),
        offerer_actor_id,
        status: "expired",
        counterpart_actor_id: null,
        emitted_at: expired_tick - 1,
        consumated_at: null,
        expired_at: expired_tick,
    };
}

function product_weight_of(product_weights: product_weight_type[], resource_id: string): number {
    let value_index = 0
    while (value_index < product_weights.length) {
        const row = product_weights[value_index]
        value_index = value_index + 1
        if (row.resource_id === resource_id) {
            return row.weight.value
        }
    }
    return -1
}

function weight_of(weights: currency_weight_type[], market_id: string): number {
    let weight_index = 0
    while (weight_index < weights.length) {
        const row = weights[weight_index]
        weight_index = weight_index + 1
        if (row.market_id === market_id) {
            return row.weight.value
        }
    }
    return -1
}

test("[product value calculator] returns value that weights sells, ratio and need for each product in history", () => {
    const history = [
        filled_sale(club_ledger, coffee, 3, shop, worker, 1),
        filled_sale(club_ledger, coffee, 3, shop, worker, 2),
        filled_sale(friends_book, mug, 2, shop, worker, 3),
        expired_listing(friends_book, mug, 2, shop, 4),
        expired_listing(street, sassy, 1, shop, 5),
        expired_listing(street, sassy, 1, shop, 6),
    ];
    const needs = [
        { resource_id: coffee, need_level: range_natural_1_to_100(10) },
        { resource_id: mug, need_level: range_natural_1_to_100(5) },
    ];
    const product_weights = marketv2.calculators.product_weight.read(history, needs);
    equal(product_weight_of(product_weights, coffee), 100, "coffee weight is 100 because it sold twice, never expired and is the only need");
    equal(product_weight_of(product_weights, mug), 12, "mug weight is 12 because half its offers expired, its need is half the top need and the score floors");
    equal(product_weight_of(product_weights, sassy), 1, "sassy weight is 1 because nothing sold, every offer expired and nobody needs it");
});

test("[product value calculator] returns need score that weights the aggregate need across products", () => {
    const history = [
        filled_sale(club_ledger, coffee, 3, shop, worker, 1),
        filled_sale(club_ledger, tea, 2, shop, worker, 2),
    ];
    const needs = [
        { resource_id: coffee, need_level: range_natural_1_to_100(10) },
        { resource_id: tea, need_level: range_natural_1_to_100(5) },
    ];
    const product_weights = marketv2.calculators.product_weight.read(history, needs);
    equal(product_weight_of(product_weights, coffee), 100, "coffee weight is 100 because it is fully needed and fully sold");
    equal(product_weight_of(product_weights, tea), 50, "tea weight is 50 because it sells fully but its need is half the top need");
});

test("[currency weight calculator] returns equal weights when markets sell the same products", () => {
    const history = [
        filled_sale(club_ledger, coffee, 3, shop, worker, 1),
        filled_sale(club_ledger, mug, 2, shop, worker, 2),
        filled_sale(friends_book, coffee, 3, shop, worker, 3),
        filled_sale(friends_book, mug, 2, shop, worker, 4),
    ];
    const product_weights = [
        { resource_id: coffee, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(100), weight: range_natural_1_to_100(100) },
        { resource_id: mug, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(50), weight: range_natural_1_to_100(50) },
    ];
    const weights = marketv2.calculators.currency_weight.read([club_ledger, friends_book], history, product_weights);
    equal(weight_of(weights, club_ledger), 75, "club weight is 75 because it sells two shared products at rarity one half");
    equal(weight_of(weights, friends_book), 75, "friends weight is 75 because it sells the same two shared products");
});

test("[currency weight calculator] returns stronger weight for the market selling an exclusive product", () => {
    const history = [
        filled_sale(club_ledger, exclusive_g, 8, shop, worker, 1),
        filled_sale(club_ledger, coffee, 3, shop, worker, 2),
        filled_sale(club_ledger, mug, 2, shop, worker, 3),
        filled_sale(friends_book, coffee, 3, shop, worker, 4),
        filled_sale(friends_book, mug, 2, shop, worker, 5),
    ];
    const product_weights = [
        { resource_id: exclusive_g, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(100), weight: range_natural_1_to_100(100) },
        { resource_id: coffee, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(50), weight: range_natural_1_to_100(50) },
        { resource_id: mug, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(25), weight: range_natural_1_to_100(25) },
    ];
    const weights = marketv2.calculators.currency_weight.read([club_ledger, friends_book], history, product_weights);
    equal(weight_of(weights, club_ledger), 137.5, "club weight is 137.5 because the exclusive product keeps full rarity and gushes full value");
    equal(weight_of(weights, friends_book), 37.5, "friends weight is 37.5 because coffee and mug are shared and only keep half rarity");
});

test("[currency weight calculator] returns gateway boosted weight for the market selling the only shared product", () => {
    const history = [
        filled_sale(club_ledger, exclusive_g, 8, shop, worker, 1),
        filled_sale(club_ledger, bridge_e, 5, shop, worker, 2),
        filled_sale(friends_book, bridge_e, 5, shop, worker, 3),
        filled_sale(friends_book, shared_f, 4, shop, worker, 4),
        filled_sale(friends_book, shared_h, 4, shop, worker, 5),
        filled_sale(street, shared_f, 4, shop, worker, 6),
        filled_sale(street, shared_h, 4, shop, worker, 7),
    ];
    const product_weights = [
        { resource_id: exclusive_g, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(100), weight: range_natural_1_to_100(100) },
        { resource_id: bridge_e, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(50), weight: range_natural_1_to_100(50) },
        { resource_id: shared_f, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(25), weight: range_natural_1_to_100(25) },
        { resource_id: shared_h, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(25), weight: range_natural_1_to_100(25) },
    ];
    const weights = marketv2.calculators.currency_weight.read([club_ledger, friends_book, street], history, product_weights);
    equal(weight_of(weights, club_ledger), 150, "club weight is 150 because the exclusive product is full rarity and the bridge product doubles");
    equal(weight_of(weights, friends_book), 75, "friends weight is 75 because the bridge product doubles and two shared products add a quarter");
    equal(weight_of(weights, street), 25, "street weight is 25 because nothing exclusive or bridging is sold there");
});

test("[currency weight calculator] returns stronger gateway boost when the bonus knob is raised", () => {
    const history = [
        filled_sale(club_ledger, exclusive_g, 8, shop, worker, 1),
        filled_sale(club_ledger, bridge_e, 5, shop, worker, 2),
        filled_sale(friends_book, bridge_e, 5, shop, worker, 3),
        filled_sale(friends_book, shared_f, 4, shop, worker, 4),
        filled_sale(friends_book, shared_h, 4, shop, worker, 5),
        filled_sale(street, shared_f, 4, shop, worker, 6),
        filled_sale(street, shared_h, 4, shop, worker, 7),
    ];
    const product_weights = [
        { resource_id: exclusive_g, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(100), weight: range_natural_1_to_100(100) },
        { resource_id: bridge_e, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(50), weight: range_natural_1_to_100(50) },
        { resource_id: shared_f, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(25), weight: range_natural_1_to_100(25) },
        { resource_id: shared_h, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(25), weight: range_natural_1_to_100(25) },
    ];
    const weights = marketv2.calculators.currency_weight.read([club_ledger, friends_book, street], history, product_weights, 3);
    equal(weight_of(weights, club_ledger), 200, "club weight is 200 because the exclusive product is full rarity and the bridge product quadruples");
    equal(weight_of(weights, friends_book), 125, "friends weight is 125 because the bridge product quadruples");
    equal(weight_of(weights, street), 25, "street weight stays 25 because no bridge product is sold there");
});