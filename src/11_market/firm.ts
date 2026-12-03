import { all_of, any_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { add_operation_line, init_operations_ledger, query_operation_lines } from "./ledger";
import { firm_recipe_for } from "./firm_recipes";
import {
    firm_actor_kind,
    firm_anxiety_bump,
    firm_anxiety_ticks,
    firm_consolidation_operations,
    firm_placeholder_price,
    firm_starting_shop_credits,
    firm_starting_worker_credits,
    firm_uncertain_quantity,
    market_deny_reason,
    market_side,
} from "./firm_types";
import type {
    firm_actor_type,
    firm_buy_offer_type,
    firm_fill_type,
    firm_produce_type,
    firm_recipe_type,
    firm_world_type,
} from "./firm_types";
import type { market_resource_id_type } from "./types";

export function init_firm_shop(id: number): firm_actor_type {
    return {
        id,
        kind: firm_actor_kind.shop,
        credits: firm_starting_shop_credits,
        stocks: [],
        buy_offers: [],
        paid_prices: [],
        output_asks: [],
        last_produce_cost: [],
    };
}

export function init_firm_worker(id: number): firm_actor_type {
    return {
        id,
        kind: firm_actor_kind.worker,
        credits: firm_starting_worker_credits,
        stocks: [],
        buy_offers: [],
        paid_prices: [],
        output_asks: [],
        last_produce_cost: [],
    };
}

export function init_firm_world(actors: firm_actor_type[]): firm_world_type {
    return {
        actors,
        operations_ledger: init_operations_ledger(),
    };
}

export function find_firm_actor(world: firm_world_type, actor_id: number): firm_actor_type | "none" {
    let actor_index = 0;
    while (is(actor_index, "lower_than", world.actors.length)) {
        const actor = world.actors[actor_index];
        const is_this_actor = is(actor.id, "equal_to", actor_id);
        if (is_this_actor) {
            return actor;
        }
        actor_index = actor_index + 1;
    }
    return "none";
}

export function firm_stock_quantity(actor: firm_actor_type, resource_id: market_resource_id_type): number {
    let stock_index = 0;
    while (is(stock_index, "lower_than", actor.stocks.length)) {
        const entry = actor.stocks[stock_index];
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return entry.quantity;
        }
        stock_index = stock_index + 1;
    }
    return 0;
}

function set_firm_stock(actor: firm_actor_type, resource_id: market_resource_id_type, quantity: number) {
    let stock_index = 0;
    while (is(stock_index, "lower_than", actor.stocks.length)) {
        const entry = actor.stocks[stock_index];
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            entry.quantity = quantity;
            return;
        }
        stock_index = stock_index + 1;
    }
    actor.stocks.push({
        resource_id,
        quantity,
    });
}

function add_firm_stock(actor: firm_actor_type, resource_id: market_resource_id_type, delta: number) {
    const held = firm_stock_quantity(actor, resource_id);
    let next_quantity = held + delta;
    const next_is_below_zero = is(next_quantity, "lower_than", 0);
    if (next_is_below_zero) {
        next_quantity = 0;
    }
    set_firm_stock(actor, resource_id, next_quantity);
}

export function firm_resource_operation_count(world: firm_world_type, resource_id: market_resource_id_type): number {
    const lines = query_operation_lines(world.operations_ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id,
    });
    return lines.length;
}

function firm_resource_snapped_prices(world: firm_world_type, resource_id: market_resource_id_type): number[] {
    const lines = query_operation_lines(world.operations_ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id,
    });
    const prices: number[] = [];
    let line_index = 0;
    while (is(line_index, "lower_than", lines.length)) {
        prices.push(lines[line_index].snapped_price);
        line_index = line_index + 1;
    }
    return prices;
}

function insert_sorted_price(sorted_prices: number[], price: number) {
    let insert_at = sorted_prices.length;
    let price_index = 0;
    while (is(price_index, "lower_than", sorted_prices.length)) {
        const listed_is_larger = is(sorted_prices[price_index], "larger_than", price);
        if (listed_is_larger) {
            insert_at = price_index;
            break;
        }
        price_index = price_index + 1;
    }
    sorted_prices.splice(insert_at, 0, price);
}

function median_price(prices: readonly number[]): number {
    const price_count = prices.length;
    const has_no_prices = is(price_count, "equal_to", 0);
    if (has_no_prices) {
        return firm_placeholder_price;
    }
    const sorted_prices: number[] = [];
    let price_index = 0;
    while (is(price_index, "lower_than", price_count)) {
        insert_sorted_price(sorted_prices, prices[price_index]);
        price_index = price_index + 1;
    }
    const half_count = Math.floor(price_count / 2);
    const count_is_even = is(price_count, "equal_to", half_count * 2);
    if (count_is_even) {
        return (sorted_prices[half_count - 1] + sorted_prices[half_count]) / 2;
    }
    return sorted_prices[half_count];
}

export function firm_resource_quality(world: firm_world_type, resource_id: market_resource_id_type): number {
    const prices = firm_resource_snapped_prices(world, resource_id);
    const price_count = prices.length;
    const has_no_disagreement = is(price_count, "lower_or_equal_than", 1);
    if (has_no_disagreement) {
        return 1;
    }
    let price_sum = 0;
    let price_index = 0;
    while (is(price_index, "lower_than", price_count)) {
        price_sum = price_sum + prices[price_index];
        price_index = price_index + 1;
    }
    const mean_price = price_sum / price_count;
    let deviation_sum = 0;
    price_index = 0;
    while (is(price_index, "lower_than", price_count)) {
        let deviation = prices[price_index] - mean_price;
        const deviation_is_below_zero = is(deviation, "lower_than", 0);
        if (deviation_is_below_zero) {
            deviation = -deviation;
        }
        deviation_sum = deviation_sum + deviation;
        price_index = price_index + 1;
    }
    const mean_absolute_deviation = deviation_sum / price_count;
    const mean_is_zero = is(mean_price, "equal_to", 0);
    const deviation_is_zero = is(mean_absolute_deviation, "equal_to", 0);
    const mean_is_zero_and_flat = all_of(mean_is_zero, deviation_is_zero);
    if (mean_is_zero_and_flat) {
        return 1;
    }
    if (mean_is_zero) {
        return 0;
    }
    const relative_spread = mean_absolute_deviation / mean_price;
    return 1 / (1 + relative_spread);
}

export function firm_resource_consolidation(world: firm_world_type, resource_id: market_resource_id_type): number {
    const operation_count = firm_resource_operation_count(world, resource_id);
    let quantity_score = operation_count / firm_consolidation_operations;
    const quantity_is_above_one = is(quantity_score, "larger_than", 1);
    if (quantity_is_above_one) {
        quantity_score = 1;
    }
    const quantity_is_below_zero = is(quantity_score, "lower_than", 0);
    if (quantity_is_below_zero) {
        quantity_score = 0;
    }
    const quality_score = firm_resource_quality(world, resource_id);
    return quantity_score * quality_score;
}

export function firm_placeholder_or_last_price(world: firm_world_type, resource_id: market_resource_id_type): number {
    const consolidation = firm_resource_consolidation(world, resource_id);
    const prices = firm_resource_snapped_prices(world, resource_id);
    const typical_price = median_price(prices);
    const from_placeholder = firm_placeholder_price * (1 - consolidation);
    const from_tape = typical_price * consolidation;
    return from_placeholder + from_tape;
}

function last_paid_for(shop: firm_actor_type, resource_id: market_resource_id_type): number {
    let paid_index = 0;
    while (is(paid_index, "lower_than", shop.paid_prices.length)) {
        const paid = shop.paid_prices[paid_index];
        const is_this_resource = is(paid.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return paid.price;
        }
        paid_index = paid_index + 1;
    }
    return firm_placeholder_price;
}

function set_last_paid(shop: firm_actor_type, resource_id: market_resource_id_type, price: number) {
    let paid_index = 0;
    while (is(paid_index, "lower_than", shop.paid_prices.length)) {
        const paid = shop.paid_prices[paid_index];
        const is_this_resource = is(paid.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            paid.price = price;
            return;
        }
        paid_index = paid_index + 1;
    }
    shop.paid_prices.push({
        resource_id,
        price,
    });
}

function last_produce_cost_for(shop: firm_actor_type, resource_id: market_resource_id_type): number | "none" {
    let cost_index = 0;
    while (is(cost_index, "lower_than", shop.last_produce_cost.length)) {
        const row = shop.last_produce_cost[cost_index];
        const is_this_resource = is(row.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return row.price;
        }
        cost_index = cost_index + 1;
    }
    return "none";
}

function set_last_produce_cost(shop: firm_actor_type, resource_id: market_resource_id_type, cost: number) {
    let cost_index = 0;
    while (is(cost_index, "lower_than", shop.last_produce_cost.length)) {
        const row = shop.last_produce_cost[cost_index];
        const is_this_resource = is(row.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            row.price = cost;
            return;
        }
        cost_index = cost_index + 1;
    }
    shop.last_produce_cost.push({
        resource_id,
        price: cost,
    });
}

function set_output_ask(shop: firm_actor_type, resource_id: market_resource_id_type, price: number) {
    let ask_index = 0;
    while (is(ask_index, "lower_than", shop.output_asks.length)) {
        const row = shop.output_asks[ask_index];
        const is_this_resource = is(row.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            row.price = price;
            return;
        }
        ask_index = ask_index + 1;
    }
    shop.output_asks.push({
        resource_id,
        price,
    });
}

export function firm_output_ask_of(shop: firm_actor_type, resource_id: market_resource_id_type): number | "none" {
    let ask_index = 0;
    while (is(ask_index, "lower_than", shop.output_asks.length)) {
        const row = shop.output_asks[ask_index];
        const is_this_resource = is(row.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return row.price;
        }
        ask_index = ask_index + 1;
    }
    return "none";
}

function find_buy_offer(shop: firm_actor_type, resource_id: market_resource_id_type): firm_buy_offer_type | "none" {
    let offer_index = 0;
    while (is(offer_index, "lower_than", shop.buy_offers.length)) {
        const offer = shop.buy_offers[offer_index];
        const is_this_resource = is(offer.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return offer;
        }
        offer_index = offer_index + 1;
    }
    return "none";
}

function denied_fill(deny_reason: market_deny_reason, snapped_price: number): firm_fill_type {
    return {
        moved: false,
        deny_reason,
        snapped_price,
    };
}

export function plan_shop_buy_offers(world: firm_world_type, shop_id: number, output_id: market_resource_id_type) {
    const shop = find_firm_actor(world, shop_id);
    if (shop === "none") {
        return;
    }
    const shop_is_not_a_shop = is(shop.kind, "different_than", firm_actor_kind.shop);
    if (shop_is_not_a_shop) {
        return;
    }
    const recipe = firm_recipe_for(output_id);
    if (recipe === "none") {
        return;
    }
    const unsold_output = firm_stock_quantity(shop, output_id);
    const output_is_unsold = is(unsold_output, "larger_than", 0);
    const previous_offers = shop.buy_offers;
    shop.buy_offers = [];
    let ingredient_index = 0;
    while (is(ingredient_index, "lower_than", recipe.ingredients.length)) {
        const ingredient = recipe.ingredients[ingredient_index];
        const held = firm_stock_quantity(shop, ingredient.resource_id);
        const already_has_enough = is(held, "larger_or_equal_than", ingredient.quantity);
        const skip_paid_bid = any_of(output_is_unsold, already_has_enough);
        if (skip_paid_bid) {
            shop.buy_offers.push({
                resource_id: ingredient.resource_id,
                price: 0,
                quantity: 0,
                ticks_unfilled: 0,
            });
            ingredient_index = ingredient_index + 1;
            continue;
        }
        const previous = find_buy_offer({ ...shop, buy_offers: previous_offers }, ingredient.resource_id);
        const previous_is_open =
            previous !== "none" && is(previous.quantity, "larger_than", 0) && is(previous.price, "larger_than", 0);
        if (previous_is_open && previous !== "none") {
            shop.buy_offers.push(previous);
            ingredient_index = ingredient_index + 1;
            continue;
        }
        shop.buy_offers.push({
            resource_id: ingredient.resource_id,
            price: firm_placeholder_or_last_price(world, ingredient.resource_id),
            quantity: firm_uncertain_quantity,
            ticks_unfilled: 0,
        });
        ingredient_index = ingredient_index + 1;
    }
    cap_shop_buy_offers(shop);
}

function paid_open_offer_count(shop: firm_actor_type): number {
    let open_count = 0;
    let offer_index = 0;
    while (is(offer_index, "lower_than", shop.buy_offers.length)) {
        const offer = shop.buy_offers[offer_index];
        const quantity_is_open = is(offer.quantity, "larger_than", 0);
        const price_is_open = is(offer.price, "larger_than", 0);
        const offer_is_paid = all_of(quantity_is_open, price_is_open);
        if (offer_is_paid) {
            open_count = open_count + 1;
        }
        offer_index = offer_index + 1;
    }
    return open_count;
}

function cap_shop_buy_offers(shop: firm_actor_type) {
    const credits_are_empty = is(shop.credits, "lower_or_equal_than", 0);
    if (credits_are_empty) {
        let closed_index = 0;
        while (is(closed_index, "lower_than", shop.buy_offers.length)) {
            const offer = shop.buy_offers[closed_index];
            offer.price = 0;
            offer.quantity = 0;
            closed_index = closed_index + 1;
        }
        return;
    }
    const open_count = paid_open_offer_count(shop);
    const no_paid_offers = is(open_count, "lower_or_equal_than", 0);
    if (no_paid_offers) {
        return;
    }
    const max_bid = shop.credits / open_count;
    let offer_index = 0;
    while (is(offer_index, "lower_than", shop.buy_offers.length)) {
        const offer = shop.buy_offers[offer_index];
        const quantity_is_open = is(offer.quantity, "larger_than", 0);
        const price_is_open = is(offer.price, "larger_than", 0);
        const offer_is_paid = all_of(quantity_is_open, price_is_open);
        if (not(offer_is_paid)) {
            offer_index = offer_index + 1;
            continue;
        }
        const price_is_above_share = is(offer.price, "larger_than", max_bid);
        if (price_is_above_share) {
            offer.price = max_bid;
        }
        offer_index = offer_index + 1;
    }
}

export function tick_firm_anxiety(world: firm_world_type, shop_id: number) {
    const shop = find_firm_actor(world, shop_id);
    if (shop === "none") {
        return;
    }
    let offer_index = 0;
    while (is(offer_index, "lower_than", shop.buy_offers.length)) {
        const offer = shop.buy_offers[offer_index];
        const offer_is_closed = is(offer.quantity, "lower_or_equal_than", 0);
        if (offer_is_closed) {
            offer_index = offer_index + 1;
            continue;
        }
        const offer_pays_nothing = is(offer.price, "lower_or_equal_than", 0);
        if (offer_pays_nothing) {
            offer_index = offer_index + 1;
            continue;
        }
        offer.ticks_unfilled = offer.ticks_unfilled + 1;
        const anxiety_is_ready = is(offer.ticks_unfilled, "larger_or_equal_than", firm_anxiety_ticks);
        if (anxiety_is_ready) {
            offer.price = offer.price * firm_anxiety_bump;
            offer.ticks_unfilled = 0;
        }
        offer_index = offer_index + 1;
    }
    cap_shop_buy_offers(shop);
}

export function fill_shop_buy(
    world: firm_world_type,
    shop_id: number,
    worker_id: number,
    resource_id: market_resource_id_type,
): firm_fill_type {
    const shop = find_firm_actor(world, shop_id);
    if (shop === "none") {
        return denied_fill(market_deny_reason.missing_station, 0);
    }
    const worker = find_firm_actor(world, worker_id);
    if (worker === "none") {
        return denied_fill(market_deny_reason.missing_operator, 0);
    }
    const offer = find_buy_offer(shop, resource_id);
    if (offer === "none") {
        return denied_fill(market_deny_reason.no_matching_profile, 0);
    }
    const offer_is_closed = is(offer.quantity, "lower_or_equal_than", 0);
    if (offer_is_closed) {
        return denied_fill(market_deny_reason.door_closed, offer.price);
    }
    const offer_pays_nothing = is(offer.price, "lower_or_equal_than", 0);
    if (offer_pays_nothing) {
        return denied_fill(market_deny_reason.door_closed, offer.price);
    }
    const worker_stock = firm_stock_quantity(worker, resource_id);
    const worker_has_none = is(worker_stock, "lower_or_equal_than", 0);
    if (worker_has_none) {
        return denied_fill(market_deny_reason.operator_has_none, offer.price);
    }
    const shop_cannot_pay = is(shop.credits, "lower_than", offer.price);
    if (shop_cannot_pay) {
        return denied_fill(market_deny_reason.credit_too_low, offer.price);
    }
    add_firm_stock(worker, resource_id, -1);
    add_firm_stock(shop, resource_id, 1);
    shop.credits = shop.credits - offer.price;
    worker.credits = worker.credits + offer.price;
    set_last_paid(shop, resource_id, offer.price);
    offer.quantity = offer.quantity - 1;
    offer.ticks_unfilled = 0;
    add_operation_line(world.operations_ledger, {
        operator_id: worker.id,
        station_id: shop.id,
        side: market_side.sell,
        resource_id,
        quantity: 1,
        snapped_price: offer.price,
    });
    return {
        moved: true,
        deny_reason: market_deny_reason.none,
        snapped_price: offer.price,
    };
}

function recipe_cost(shop: firm_actor_type, recipe: firm_recipe_type): number {
    let cost = 0;
    let ingredient_index = 0;
    while (is(ingredient_index, "lower_than", recipe.ingredients.length)) {
        const ingredient = recipe.ingredients[ingredient_index];
        const paid = last_paid_for(shop, ingredient.resource_id);
        cost = cost + paid * ingredient.quantity;
        ingredient_index = ingredient_index + 1;
    }
    return cost;
}

function shop_has_ingredients(shop: firm_actor_type, recipe: firm_recipe_type): boolean {
    let ingredient_index = 0;
    while (is(ingredient_index, "lower_than", recipe.ingredients.length)) {
        const ingredient = recipe.ingredients[ingredient_index];
        const held = firm_stock_quantity(shop, ingredient.resource_id);
        const held_is_short = is(held, "lower_than", ingredient.quantity);
        if (held_is_short) {
            return false;
        }
        ingredient_index = ingredient_index + 1;
    }
    return true;
}

function take_recipe_ingredients(shop: firm_actor_type, recipe: firm_recipe_type) {
    let ingredient_index = 0;
    while (is(ingredient_index, "lower_than", recipe.ingredients.length)) {
        const ingredient = recipe.ingredients[ingredient_index];
        add_firm_stock(shop, ingredient.resource_id, -ingredient.quantity);
        ingredient_index = ingredient_index + 1;
    }
}

export function shop_ask_price(world: firm_world_type, shop_id: number, output_id: market_resource_id_type): number | "none" {
    const shop = find_firm_actor(world, shop_id);
    if (shop === "none") {
        return "none";
    }
    const own_cost = last_produce_cost_for(shop, output_id);
    if (own_cost === "none") {
        return "none";
    }
    let ask_sum = own_cost;
    let ask_count = 1;
    let actor_index = 0;
    while (is(actor_index, "lower_than", world.actors.length)) {
        const actor = world.actors[actor_index];
        const is_self = is(actor.id, "equal_to", shop_id);
        if (is_self) {
            actor_index = actor_index + 1;
            continue;
        }
        const is_shop = is(actor.kind, "equal_to", firm_actor_kind.shop);
        if (not(is_shop)) {
            actor_index = actor_index + 1;
            continue;
        }
        const other_ask = firm_output_ask_of(actor, output_id);
        if (other_ask === "none") {
            actor_index = actor_index + 1;
            continue;
        }
        ask_sum = ask_sum + other_ask;
        ask_count = ask_count + 1;
        actor_index = actor_index + 1;
    }
    return ask_sum / ask_count;
}

export function produce_firm_output(world: firm_world_type, shop_id: number, output_id: market_resource_id_type): firm_produce_type {
    const shop = find_firm_actor(world, shop_id);
    if (shop === "none") {
        return {
            produced: false,
            deny_reason: market_deny_reason.missing_station,
            cost: 0,
        };
    }
    const recipe = firm_recipe_for(output_id);
    if (recipe === "none") {
        return {
            produced: false,
            deny_reason: market_deny_reason.no_matching_profile,
            cost: 0,
        };
    }
    const has_ingredients = shop_has_ingredients(shop, recipe);
    if (not(has_ingredients)) {
        return {
            produced: false,
            deny_reason: market_deny_reason.station_has_none,
            cost: 0,
        };
    }
    const cost = recipe_cost(shop, recipe);
    take_recipe_ingredients(shop, recipe);
    add_firm_stock(shop, output_id, 1);
    set_last_produce_cost(shop, output_id, cost);
    const ask = shop_ask_price(world, shop_id, output_id);
    let listed_ask = cost;
    if (ask !== "none") {
        listed_ask = ask;
    }
    set_output_ask(shop, output_id, listed_ask);
    plan_shop_buy_offers(world, shop_id, output_id);
    return {
        produced: true,
        deny_reason: market_deny_reason.none,
        cost,
    };
}

export function fill_shop_sell(
    world: firm_world_type,
    shop_id: number,
    worker_id: number,
    output_id: market_resource_id_type,
): firm_fill_type {
    const shop = find_firm_actor(world, shop_id);
    if (shop === "none") {
        return denied_fill(market_deny_reason.missing_station, 0);
    }
    const worker = find_firm_actor(world, worker_id);
    if (worker === "none") {
        return denied_fill(market_deny_reason.missing_operator, 0);
    }
    const shop_stock = firm_stock_quantity(shop, output_id);
    const shop_has_none = is(shop_stock, "lower_or_equal_than", 0);
    if (shop_has_none) {
        return denied_fill(market_deny_reason.station_has_none, 0);
    }
    const ask = shop_ask_price(world, shop_id, output_id);
    if (ask === "none") {
        return denied_fill(market_deny_reason.no_matching_profile, 0);
    }
    const worker_cannot_pay = is(worker.credits, "lower_than", ask);
    if (worker_cannot_pay) {
        return denied_fill(market_deny_reason.credit_too_low, ask);
    }
    add_firm_stock(shop, output_id, -1);
    add_firm_stock(worker, output_id, 1);
    worker.credits = worker.credits - ask;
    shop.credits = shop.credits + ask;
    add_operation_line(world.operations_ledger, {
        operator_id: worker.id,
        station_id: shop.id,
        side: market_side.buy,
        resource_id: output_id,
        quantity: 1,
        snapped_price: ask,
    });
    const leftover = firm_stock_quantity(shop, output_id);
    const shelf_is_empty = is(leftover, "lower_or_equal_than", 0);
    if (shelf_is_empty) {
        plan_shop_buy_offers(world, shop_id, output_id);
    }
    return {
        moved: true,
        deny_reason: market_deny_reason.none,
        snapped_price: ask,
    };
}

export function firm_buy_offer_of(shop: firm_actor_type, resource_id: market_resource_id_type): firm_buy_offer_type | "none" {
    return find_buy_offer(shop, resource_id);
}
