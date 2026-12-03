import { test } from "node:test";
import { equal } from "node:assert/strict";
import { basket_buy_evaluator } from "../../11_market/basket_buy_evaluator";
import { firm_good } from "../../11_market/firm_types";
import type { shop_sell_bid_type, worker_need_row_type, worker_price_memory_type } from "../../11_market/worker_buy_types";
import { established_price, need_levels, scores } from "./market_numbers";

const empty_history: worker_price_memory_type[] = [];

function coffee_need(weight: number): worker_need_row_type {
    return {
        resource_id: firm_good.coffee_beverage,
        need_weight: weight,
    };
}

function sassy_need(weight: number): worker_need_row_type {
    return {
        resource_id: firm_good.sassy,
        need_weight: weight,
    };
}

function sell_bid(resource_id: firm_good, price: number, how_established: number): shop_sell_bid_type {
    return {
        resource_id,
        price,
        established_price: how_established,
    };
}

test("[basket buy evaluator] rejects the offer until the product is affordable", () => {
    const needs = [coffee_need(need_levels.high)];
    const first_ask = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start * 1.2, established_price.medium)],
        scores.start,
        scores.start,
        empty_history,
    );
    const first_ask_accepted_resources_quantity = first_ask.accepted_resource_ids.length;
    equal(first_ask_accepted_resources_quantity, 0, "coffee bid rejected because it cannot be afforded");
    const second_ask = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start * 1.2 * 0.9, established_price.medium)],
        scores.start,
        scores.start,
        empty_history,
    );
    const second_ask_accepted_resources_quantity = second_ask.accepted_resource_ids.length;
    equal(second_ask_accepted_resources_quantity, 0, "coffee bid rejected because it cannot be afforded");
    const third_ask = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start * 1.2 * 0.9 * 0.9, established_price.medium)],
        scores.start,
        scores.start,
        empty_history,
    );
    const third_ask_accepted_resources_quantity = third_ask.accepted_resource_ids.length;
    const third_ask_accepted_resource = third_ask.accepted_resource_ids[0];
    equal(third_ask_accepted_resources_quantity, 1, "coffee bid accepted because it can be afforded");
    equal(third_ask_accepted_resource, firm_good.coffee_beverage, "accepted bid is coffee beverage");
});

test("[basket buy evaluator] rejects the offer until price is slightly consolidated", () => {
    const needs = [coffee_need(need_levels.high)];
    const rumored_ask = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start * 0.5, established_price.low)],
        scores.start,
        scores.start,
        empty_history,
    );
    const rumored_ask_accepted_resources_quantity = rumored_ask.accepted_resource_ids.length;
    equal(rumored_ask_accepted_resources_quantity, 0, "coffee bid rejected because the price is not slightly consolidated");
    const slightly_consolidated_ask = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start * 0.5, established_price.medium)],
        scores.start,
        scores.start,
        empty_history,
    );
    const slightly_consolidated_accepted_resources_quantity = slightly_consolidated_ask.accepted_resource_ids.length;
    const slightly_consolidated_accepted_resource = slightly_consolidated_ask.accepted_resource_ids[0];
    equal(slightly_consolidated_accepted_resources_quantity, 1, "coffee bid accepted because the price is slightly consolidated");
    equal(slightly_consolidated_accepted_resource, firm_good.coffee_beverage, "accepted bid is coffee beverage");
});

test("[basket buy evaluator] refuses coffee and sassy when the pair costs more than cash", () => {
    const needs = [coffee_need(need_levels.high), sassy_need(need_levels.very_low)];
    const bids = [
        sell_bid(firm_good.coffee_beverage, scores.start * 0.5, established_price.high),
        sell_bid(firm_good.sassy, scores.start * 0.6, established_price.high),
    ];
    const basket = basket_buy_evaluator.read(needs, bids, scores.start, scores.start, empty_history);
    const accepted_resources_quantity = basket.accepted_resource_ids.length;
    const scored_choices_quantity = basket.scored_choices.length;
    equal(accepted_resources_quantity, 0, "pair costs more than cash so nothing is taken");
    equal(scored_choices_quantity, 2, "both asks are still scored");
});

test("[basket buy evaluator] takes coffee and sassy when the pair fits cash", () => {
    const needs = [coffee_need(need_levels.high), sassy_need(need_levels.very_low)];
    const bids = [
        sell_bid(firm_good.coffee_beverage, scores.start * 0.5, established_price.high),
        sell_bid(firm_good.sassy, scores.start * 0.5, established_price.high),
    ];
    const basket = basket_buy_evaluator.read(needs, bids, scores.start, scores.start, empty_history);
    const accepted_resources_quantity = basket.accepted_resource_ids.length;
    const first_accepted_resource = basket.accepted_resource_ids[0];
    const second_accepted_resource = basket.accepted_resource_ids[1];
    equal(accepted_resources_quantity, 2, "pair fits cash so both are taken");
    equal(first_accepted_resource, firm_good.coffee_beverage, "first take is coffee beverage");
    equal(second_accepted_resource, firm_good.sassy, "second take is sassy");
});

test("[basket buy evaluator] takes nothing when one need has no ask", () => {
    const needs = [coffee_need(need_levels.high), sassy_need(need_levels.very_low)];
    const bids = [sell_bid(firm_good.coffee_beverage, scores.start * 0.5, established_price.high)];
    const basket = basket_buy_evaluator.read(needs, bids, scores.start, scores.start, empty_history);
    const accepted_resources_quantity = basket.accepted_resource_ids.length;
    const scored_choices_quantity = basket.scored_choices.length;
    equal(accepted_resources_quantity, 0, "sassy has no ask so the basket stays empty");
    equal(scored_choices_quantity, 1, "coffee ask is still scored");
});

test("[basket buy evaluator] scores a gift as full and a too expensive ask worse than the street", () => {
    const needs = [coffee_need(need_levels.high)];
    const history: worker_price_memory_type[] = [
        {
            resource_id: firm_good.coffee_beverage,
            last_consolidated_price: scores.start,
            established_price: established_price.high,
        },
    ];
    const gift = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start * 0.7, established_price.high)],
        scores.start,
        scores.start,
        history,
    );
    const gift_bid_score = gift.scored_choices[0].bid_score;
    equal(gift_bid_score, scores.full, "ask below the street price scores full");
    const street = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start, established_price.high)],
        scores.start,
        scores.start,
        history,
    );
    const street_bid_score = street.scored_choices[0].bid_score;
    equal(street_bid_score, scores.full, "ask at the street price scores full");
    const expensive = basket_buy_evaluator.read(
        needs,
        [sell_bid(firm_good.coffee_beverage, scores.start * 2, established_price.high)],
        scores.start * 2,
        scores.start * 2,
        history,
    );
    const expensive_bid_score = expensive.scored_choices[0].bid_score;
    const expensive_score_is_worse_than_street = expensive_bid_score < street_bid_score;
    equal(expensive_score_is_worse_than_street, true, "ask above the street price scores worse than the street");
});

test("[basket buy evaluator] pays with cash not perceived wealth", () => {
    const needs = [coffee_need(need_levels.high)];
    const bids = [sell_bid(firm_good.coffee_beverage, scores.start * 0.8, established_price.high)];
    const basket = basket_buy_evaluator.read(needs, bids, scores.start * 0.5, scores.start, empty_history);
    equal(basket.perceived_wealth, 8.5, "felt wealth is the weighted average of cash and peak");
    const accepted_resources_quantity = basket.accepted_resource_ids.length;
    equal(accepted_resources_quantity, 0, "ask above cash is refused even when felt wealth could cover it");
});
