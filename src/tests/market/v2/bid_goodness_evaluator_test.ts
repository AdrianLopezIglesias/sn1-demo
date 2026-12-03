import { test } from "node:test";
import { equal } from "node:assert/strict";
import { marketv2 } from "../../../11_market/v2";
import type { bid_score_type, currency_weight_type, market_operation_type, product_weight_type } from "../../../11_market/v2";
import {
  range_natural_1_to_100,
  range_rational_0_to_1000,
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

const coffee_weights: product_weight_type[] = [
    { resource_id: coffee, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(100), weight: range_natural_1_to_100(100) },
    { resource_id: mug, sell_score: range_natural_1_to_100(100), ratio_score: range_natural_1_to_100(100), need_score: range_natural_1_to_100(50), weight: range_natural_1_to_100(50) },
];

const club_weight: currency_weight_type[] = [
    { market_id: club_ledger, weight: range_rational_0_to_1000(1) },
    { market_id: street, weight: range_rational_0_to_1000(0.5) },
];

test("[bid goodness evaluator] returns pending bids ranked with the cheaper price first for the same resource", () => {
    const operations = [
        pending_listing(club_ledger, coffee, 4, shop),
        pending_listing(club_ledger, coffee, 2, shop_b),
    ];
    const ranked = marketv2.calculators.bid_goodness.read(operations, coffee_weights, club_weight);
    equal(ranked.length, 2, "ranked list holds both pending bids");
    equal(ranked[0].price.value, 2, "cheapest bid is first because its score is the highest");
    equal(ranked[0].score.value, 100, "cheapest score is 100 because price 100 times currency 100 times weight 100 divided by 10000");
    equal(ranked[1].score.value, 1, "expensive score is 1 because price 1 times currency 100 times weight 100 divided by 10000");
});

test("[bid goodness evaluator] ranks the weak currency bid first when the price matches", () => {
    const operations = [
        pending_listing(club_ledger, coffee, 3, shop),
        pending_listing(street, coffee, 3, shop_b),
    ];
    const ranked = marketv2.calculators.bid_goodness.read(operations, coffee_weights, club_weight);
    equal(ranked[0].market_id, street, "street bid is first because its weaker currency scores 100 against the club credit at 1");
    equal(ranked[0].score.value, 100, "street score is 100 because price 100 times currency 100 times weight 100 divided by 10000");
    equal(ranked[1].score.value, 1, "club score is 1 because price 100 times currency 1 times weight 100 divided by 10000");
});

test("[bid goodness evaluator] ranks the bargain corner above the expensive strong credit corner", () => {
    const operations = [
        pending_listing(club_ledger, coffee, 4, shop),
        pending_listing(street, coffee, 2, shop_b),
    ];
    const ranked = marketv2.calculators.bid_goodness.read(operations, coffee_weights, club_weight);
    equal(ranked[0].market_id, street, "street bargain is first because cheap price 100 times weak currency 100");
    equal(ranked[0].score.value, 100, "bargain score is 100 because price 100 times currency 100 times weight 100 divided by 10000");
    equal(ranked[1].score.value, 1, "expensive strong credit score clamps to 1 because it would sit below the score band");
});

test("[bid goodness evaluator] returns equal scores when price and currency compete in opposite corners", () => {
    const operations = [
        pending_listing(club_ledger, coffee, 2, shop),
        pending_listing(street, coffee, 4, shop_b),
    ];
    const ranked = marketv2.calculators.bid_goodness.read(operations, coffee_weights, club_weight);
    equal(ranked.length, 2, "ranked list holds both mixed corner bids");
    equal(ranked[0].score.value, 1, "club score is 1 because cheap price 100 pays with the strong currency at 1, times weight 100, divided by 10000");
    equal(ranked[1].score.value, 1, "street score is 1 because weak currency 100 pays the expensive price at 1, times weight 100, divided by 10000");
});

test("[bid goodness evaluator] returns only pending bids when evaluating a mixed operation history", () => {
    const operations = [
        filled_sale(club_ledger, coffee, 3, shop, worker, 1),
        expired_listing(club_ledger, coffee, 3, shop, 2),
        pending_listing(club_ledger, coffee, 3, shop_b, 3),
    ];
    const ranked = marketv2.calculators.bid_goodness.read(operations, coffee_weights, club_weight);
    equal(ranked.length, 1, "ranked list holds one bid because filled and expired walls are not pending");
    equal(ranked[0].score.value, 100, "score is 100 because the lone pending bid is the cheapest and the weakest spectrum at a full weight");
});

test("[bid goodness evaluator] ranks the heavier product first when both corners are equal bargains", () => {
    const operations = [
        pending_listing(street, coffee, 2, shop),
        pending_listing(street, mug, 2, shop_b),
    ];
    const ranked = marketv2.calculators.bid_goodness.read(operations, coffee_weights, club_weight);
    equal(ranked[0].resource_id, coffee, "coffee sits first because weight 100 keeps the full bargain");
    equal(ranked[0].score.value, 100, "coffee score is 100 because price 100 times currency 100 times weight 100 divided by 10000");
    equal(ranked[1].score.value, 50, "mug score is 50 because price 100 times currency 100 times weight 50 divided by 10000");
});

test("[bid goodness evaluator] returns the lowest band for a bid of a product with no weight", () => {
    const operations = [
        pending_listing(club_ledger, sassy, 6, shop),
    ];
    const ranked = marketv2.calculators.bid_goodness.read(operations, coffee_weights, club_weight);
    equal(ranked.length, 1, "ranked list holds the lone pending bid");
    equal(ranked[0].product_weight.value, 1, "sassy row reports product weight 1 because no weight row exists for it");
    equal(ranked[0].score.value, 1, "sassy score clamps to 1 because the missing weight keeps only the lowest band");
});