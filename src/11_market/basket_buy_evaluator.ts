import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { established_enough, slightly_consolidated } from "./worker_buy_types";
import { wealth_perception_calculator } from "./wealth_perception_calculator";
import type {
    market_resource_id_type,
    scored_buy_choice_type,
    shop_sell_bid_type,
    worker_buy_basket_type,
    worker_need_row_type,
    worker_price_memory_type,
} from "./worker_buy_types";

function sell_bid_of(bids: readonly shop_sell_bid_type[], resource_id: market_resource_id_type): shop_sell_bid_type | "none" {
    let bid_index = 0;
    while (is(bid_index, "lower_than", bids.length)) {
        const bid = bids[bid_index];
        const is_this_good = is(bid.resource_id, "equal_to", resource_id);
        if (is_this_good) {
            return bid;
        }
        bid_index = bid_index + 1;
    }
    return "none";
}

function price_memory_of(
    history: readonly worker_price_memory_type[],
    resource_id: market_resource_id_type,
): worker_price_memory_type | "none" {
    let memory_index = 0;
    while (is(memory_index, "lower_than", history.length)) {
        const memory = history[memory_index];
        const is_this_good = is(memory.resource_id, "equal_to", resource_id);
        if (is_this_good) {
            return memory;
        }
        memory_index = memory_index + 1;
    }
    return "none";
}

function bid_score_from_memory(bid: shop_sell_bid_type, memory: worker_price_memory_type): number {
    const is_a_gift = is(bid.price, "lower_than", memory.last_consolidated_price);
    if (is_a_gift) {
        return 1;
    }
    const is_the_street_price = is(bid.price, "equal_to", memory.last_consolidated_price);
    if (is_the_street_price) {
        return 1;
    }
    const last_price_is_empty = is(memory.last_consolidated_price, "lower_or_equal_than", 0);
    if (last_price_is_empty) {
        return 0;
    }
    return (memory.last_consolidated_price / bid.price) * bid.established_price;
}

function bid_score_without_memory(bid: shop_sell_bid_type, perceived_wealth: number): number {
    const price_is_established = is(bid.established_price, "larger_or_equal_than", established_enough);
    const wealth_covers_price = is(bid.price, "lower_or_equal_than", perceived_wealth);
    const take_the_street_price = all_of(price_is_established, wealth_covers_price);
    if (take_the_street_price) {
        return 1;
    }
    const wealth_is_empty = is(perceived_wealth, "lower_or_equal_than", 0);
    if (wealth_is_empty) {
        return 0;
    }
    const cheapness = perceived_wealth / (perceived_wealth + bid.price);
    return cheapness * bid.established_price;
}

function score_one_bid(
    bid: shop_sell_bid_type,
    need_weight: number,
    history: readonly worker_price_memory_type[],
    perceived_wealth: number,
): scored_buy_choice_type {
    const memory = price_memory_of(history, bid.resource_id);
    let bid_score = 0;
    if (memory === "none") {
        bid_score = bid_score_without_memory(bid, perceived_wealth);
    }
    if (memory !== "none") {
        bid_score = bid_score_from_memory(bid, memory);
    }
    return {
        resource_id: bid.resource_id,
        price: bid.price,
        established_price: bid.established_price,
        need_score: need_weight,
        bid_score,
        take_score: need_weight * bid_score,
    };
}

function read(
    needs: readonly worker_need_row_type[],
    bids: readonly shop_sell_bid_type[],
    current_cash: number,
    last_maximum: number,
    price_history: readonly worker_price_memory_type[],
): worker_buy_basket_type {
    const perceived_wealth = wealth_perception_calculator.read(current_cash, last_maximum);
    const scored_choices: scored_buy_choice_type[] = [];
    const needed_bids: shop_sell_bid_type[] = [];
    let every_need_has_a_bid = true;
    let need_index = 0;
    while (is(need_index, "lower_than", needs.length)) {
        const need = needs[need_index];
        const bid = sell_bid_of(bids, need.resource_id);
        if (bid === "none") {
            every_need_has_a_bid = false;
            need_index = need_index + 1;
            continue;
        }
        needed_bids.push(bid);
        scored_choices.push(score_one_bid(bid, need.need_weight, price_history, perceived_wealth));
        need_index = need_index + 1;
    }
    const accepted_resource_ids: market_resource_id_type[] = [];
    const basket_is_closed = not(every_need_has_a_bid);
    if (basket_is_closed) {
        return {
            perceived_wealth,
            scored_choices,
            accepted_resource_ids,
        };
    }
    let basket_price = 0;
    let bid_index = 0;
    while (is(bid_index, "lower_than", needed_bids.length)) {
        basket_price = basket_price + needed_bids[bid_index].price;
        bid_index = bid_index + 1;
    }
    const cannot_pay = is(basket_price, "larger_than", current_cash);
    if (cannot_pay) {
        return {
            perceived_wealth,
            scored_choices,
            accepted_resource_ids,
        };
    }
    let every_bid_is_slightly_consolidated = true;
    let consolidate_index = 0;
    while (is(consolidate_index, "lower_than", needed_bids.length)) {
        const bid = needed_bids[consolidate_index];
        const bid_is_slightly_consolidated = is(bid.established_price, "larger_or_equal_than", slightly_consolidated);
        if (not(bid_is_slightly_consolidated)) {
            every_bid_is_slightly_consolidated = false;
        }
        consolidate_index = consolidate_index + 1;
    }
    if (not(every_bid_is_slightly_consolidated)) {
        return {
            perceived_wealth,
            scored_choices,
            accepted_resource_ids,
        };
    }
    let accept_index = 0;
    while (is(accept_index, "lower_than", needed_bids.length)) {
        accepted_resource_ids.push(needed_bids[accept_index].resource_id);
        accept_index = accept_index + 1;
    }
    return {
        perceived_wealth,
        scored_choices,
        accepted_resource_ids,
    };
}

export const basket_buy_evaluator = {
    read,
};
