import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import {
    fill_shop_buy,
    fill_shop_sell,
    firm_buy_offer_of,
    firm_placeholder_or_last_price,
    firm_resource_consolidation,
    firm_stock_quantity,
    init_firm_shop,
    init_firm_worker,
    init_firm_world,
    plan_shop_buy_offers,
    produce_firm_output,
    shop_ask_price,
    tick_firm_anxiety,
} from "../../11_market/firm";
import {
    firm_anxiety_ticks,
    firm_consolidation_operations,
    firm_good,
    firm_placeholder_price,
    firm_starting_shop_credits,
    firm_starting_worker_credits,
    market_deny_reason,
} from "../../11_market/firm_types";
import { add_operation_line } from "../../11_market/ledger";
import { market_side } from "../../11_market/types";

function seed_worker_stock(worker: ReturnType<typeof init_firm_worker>, resource_id: firm_good, quantity: number) {
    worker.stocks.push({
        resource_id,
        quantity,
    });
}

test("shop_starts_with_ten_credits_worker_starts_with_zero", () => {
    const shop = init_firm_shop(10);
    const worker = init_firm_worker(1);
    const shop_credits_are_ten = is(shop.credits, "equal_to", firm_starting_shop_credits);
    const worker_credits_are_zero = is(worker.credits, "equal_to", firm_starting_worker_credits);
    equal(shop_credits_are_ten, true);
    equal(worker_credits_are_zero, true);
});

test("unconsolidated_price_is_placeholder_one", () => {
    const world = init_firm_world([]);
    const price = firm_placeholder_or_last_price(world, firm_good.mug);
    const consolidation = firm_resource_consolidation(world, firm_good.mug);
    const price_is_one = is(price, "equal_to", firm_placeholder_price);
    const consolidation_is_zero = is(consolidation, "equal_to", 0);
    equal(price_is_one, true);
    equal(consolidation_is_zero, true);
});

test("half_consolidated_price_mixes_placeholder_and_last_price", () => {
    const world = init_firm_world([]);
    const half_count = firm_consolidation_operations / 2;
    let line_index = 0;
    while (is(line_index, "lower_than", half_count)) {
        add_operation_line(world.operations_ledger, {
            operator_id: 1,
            station_id: 10,
            side: market_side.sell,
            resource_id: firm_good.mug,
            quantity: 1,
            snapped_price: 2,
        });
        line_index = line_index + 1;
    }
    const consolidation = firm_resource_consolidation(world, firm_good.mug);
    const price = firm_placeholder_or_last_price(world, firm_good.mug);
    const consolidation_is_half = is(consolidation, "equal_to", 0.5);
    const price_is_one_point_five = is(price, "equal_to", 1.5);
    equal(consolidation_is_half, true);
    equal(price_is_one_point_five, true);
});

test("full_consolidated_price_uses_last_snapped_price", () => {
    const world = init_firm_world([]);
    let line_index = 0;
    while (is(line_index, "lower_than", firm_consolidation_operations)) {
        add_operation_line(world.operations_ledger, {
            operator_id: 1,
            station_id: 10,
            side: market_side.sell,
            resource_id: firm_good.mug,
            quantity: 1,
            snapped_price: 2,
        });
        line_index = line_index + 1;
    }
    const consolidation = firm_resource_consolidation(world, firm_good.mug);
    const price = firm_placeholder_or_last_price(world, firm_good.mug);
    const consolidation_is_one = is(consolidation, "equal_to", 1);
    const price_is_two = is(price, "equal_to", 2);
    equal(consolidation_is_one, true);
    equal(price_is_two, true);
});

test("outlier_operation_lowers_consolidation_and_keeps_bid_near_the_typical_price", () => {
    const world = init_firm_world([]);
    let line_index = 0;
    const homogeneous_count = firm_consolidation_operations - 1;
    while (is(line_index, "lower_than", homogeneous_count)) {
        add_operation_line(world.operations_ledger, {
            operator_id: 1,
            station_id: 10,
            side: market_side.sell,
            resource_id: firm_good.mug,
            quantity: 1,
            snapped_price: 2,
        });
        line_index = line_index + 1;
    }
    add_operation_line(world.operations_ledger, {
        operator_id: 1,
        station_id: 10,
        side: market_side.sell,
        resource_id: firm_good.mug,
        quantity: 1,
        snapped_price: 99,
    });
    const consolidation = firm_resource_consolidation(world, firm_good.mug);
    const price = firm_placeholder_or_last_price(world, firm_good.mug);
    const consolidation_is_below_one = is(consolidation, "lower_than", 1);
    const price_is_below_the_outlier = is(price, "lower_than", 10);
    const price_is_above_placeholder = is(price, "larger_than", 1);
    equal(consolidation_is_below_one, true);
    equal(price_is_below_the_outlier, true);
    equal(price_is_above_placeholder, true);
});

test("shop_posts_one_unit_buy_offers_at_placeholder_for_coffee_ingredients", () => {
    const shop = init_firm_shop(10);
    const world = init_firm_world([shop]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    const coffee_offer = firm_buy_offer_of(shop, firm_good.coffee);
    const mug_offer = firm_buy_offer_of(shop, firm_good.mug);
    const hot_water_offer = firm_buy_offer_of(shop, firm_good.hot_water);
    const coffee_is_missing = coffee_offer === "none";
    const mug_is_missing = mug_offer === "none";
    const hot_water_is_missing = hot_water_offer === "none";
    equal(coffee_is_missing, false);
    equal(mug_is_missing, false);
    equal(hot_water_is_missing, false);
    if (coffee_offer === "none") {
        return;
    }
    if (mug_offer === "none") {
        return;
    }
    if (hot_water_offer === "none") {
        return;
    }
    const coffee_price_is_one = is(coffee_offer.price, "equal_to", 1);
    const mug_price_is_one = is(mug_offer.price, "equal_to", 1);
    const hot_water_price_is_one = is(hot_water_offer.price, "equal_to", 1);
    const coffee_quantity_is_one = is(coffee_offer.quantity, "equal_to", 1);
    equal(coffee_price_is_one, true);
    equal(mug_price_is_one, true);
    equal(hot_water_price_is_one, true);
    equal(coffee_quantity_is_one, true);
});

test("shop_pays_zero_for_coffee_it_already_has", () => {
    const shop = init_firm_shop(10);
    shop.stocks.push({
        resource_id: firm_good.coffee,
        quantity: 1,
    });
    const world = init_firm_world([shop]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    const coffee_offer = firm_buy_offer_of(shop, firm_good.coffee);
    const mug_offer = firm_buy_offer_of(shop, firm_good.mug);
    const coffee_is_missing = coffee_offer === "none";
    const mug_is_missing = mug_offer === "none";
    equal(coffee_is_missing, false);
    equal(mug_is_missing, false);
    if (coffee_offer === "none") {
        return;
    }
    if (mug_offer === "none") {
        return;
    }
    const coffee_bid_is_closed = is(coffee_offer.price, "equal_to", 0);
    const mug_bid_is_open = is(mug_offer.price, "equal_to", 1);
    equal(coffee_bid_is_closed, true);
    equal(mug_bid_is_open, true);
});

test("anxiety_bumps_unfilled_hot_water_bid_by_ten_percent", () => {
    const shop = init_firm_shop(10);
    const worker = init_firm_worker(1);
    seed_worker_stock(worker, firm_good.coffee, 1);
    seed_worker_stock(worker, firm_good.mug, 1);
    const world = init_firm_world([shop, worker]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    fill_shop_buy(world, 10, 1, firm_good.coffee);
    fill_shop_buy(world, 10, 1, firm_good.mug);
    let tick_index = 0;
    while (is(tick_index, "lower_than", firm_anxiety_ticks)) {
        tick_firm_anxiety(world, 10);
        tick_index = tick_index + 1;
    }
    const hot_water_offer = firm_buy_offer_of(shop, firm_good.hot_water);
    const mug_offer = firm_buy_offer_of(shop, firm_good.mug);
    const hot_water_is_missing = hot_water_offer === "none";
    const mug_is_missing = mug_offer === "none";
    equal(hot_water_is_missing, false);
    equal(mug_is_missing, false);
    if (hot_water_offer === "none") {
        return;
    }
    if (mug_offer === "none") {
        return;
    }
    const hot_water_is_one_point_one = is(hot_water_offer.price, "equal_to", 1.1);
    const mug_stayed_one = is(mug_offer.price, "equal_to", 1);
    equal(hot_water_is_one_point_one, true);
    equal(mug_stayed_one, true);
});

test("anxiety_does_not_raise_a_bid_above_shop_credits", () => {
    const shop = init_firm_shop(10);
    shop.credits = 2;
    const world = init_firm_world([shop]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    let tick_index = 0;
    while (is(tick_index, "lower_than", 80)) {
        tick_firm_anxiety(world, 10);
        tick_index = tick_index + 1;
    }
    const coffee_offer = firm_buy_offer_of(shop, firm_good.coffee);
    const coffee_is_missing = coffee_offer === "none";
    equal(coffee_is_missing, false);
    if (coffee_offer === "none") {
        return;
    }
    const price_fits_credits = is(coffee_offer.price, "lower_or_equal_than", shop.credits);
    equal(price_fits_credits, true);
});

test("one_coffee_bid_cannot_spend_the_whole_purse", () => {
    const shop = init_firm_shop(10);
    const world = init_firm_world([shop]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    let tick_index = 0;
    while (is(tick_index, "lower_than", 80)) {
        tick_firm_anxiety(world, 10);
        tick_index = tick_index + 1;
    }
    const coffee_offer = firm_buy_offer_of(shop, firm_good.coffee);
    const coffee_is_missing = coffee_offer === "none";
    equal(coffee_is_missing, false);
    if (coffee_offer === "none") {
        return;
    }
    const share = shop.credits / 3;
    const coffee_fits_share = is(coffee_offer.price, "lower_or_equal_than", share);
    equal(coffee_fits_share, true);
});

test("first_cup_loop_closes_at_cost_when_one_worker_sold_the_chain", () => {
    const shop = init_firm_shop(10);
    const worker = init_firm_worker(1);
    seed_worker_stock(worker, firm_good.coffee, 1);
    seed_worker_stock(worker, firm_good.mug, 1);
    seed_worker_stock(worker, firm_good.hot_water, 1);
    const world = init_firm_world([shop, worker]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    const grain_fill = fill_shop_buy(world, 10, 1, firm_good.coffee);
    const mug_fill = fill_shop_buy(world, 10, 1, firm_good.mug);
    let tick_index = 0;
    while (is(tick_index, "lower_than", firm_anxiety_ticks)) {
        tick_firm_anxiety(world, 10);
        tick_index = tick_index + 1;
    }
    const steam_fill = fill_shop_buy(world, 10, 1, firm_good.hot_water);
    const grain_moved = is(grain_fill.moved, "equal_to", true);
    const mug_moved = is(mug_fill.moved, "equal_to", true);
    const steam_moved = is(steam_fill.moved, "equal_to", true);
    const steam_snapped_one_point_one = is(steam_fill.snapped_price, "equal_to", 1.1);
    const worker_earned_three_point_one = is(worker.credits, "equal_to", 3.1);
    const shop_paid_three_point_one = is(shop.credits, "equal_to", 6.9);
    equal(grain_moved, true);
    equal(mug_moved, true);
    equal(steam_moved, true);
    equal(steam_snapped_one_point_one, true);
    equal(worker_earned_three_point_one, true);
    equal(shop_paid_three_point_one, true);
    const production = produce_firm_output(world, 10, firm_good.coffee_beverage);
    const produced = is(production.produced, "equal_to", true);
    const cost_is_three_point_one = is(production.cost, "equal_to", 3.1);
    const drink_stock = firm_stock_quantity(shop, firm_good.coffee_beverage);
    const drink_stock_is_one = is(drink_stock, "equal_to", 1);
    equal(produced, true);
    equal(cost_is_three_point_one, true);
    equal(drink_stock_is_one, true);
    const grain_offer = firm_buy_offer_of(shop, firm_good.coffee);
    if (grain_offer === "none") {
        equal(false, true);
        return;
    }
    const grain_bid_is_zero = is(grain_offer.price, "equal_to", 0);
    equal(grain_bid_is_zero, true);
    const ask = shop_ask_price(world, 10, firm_good.coffee_beverage);
    const ask_is_missing = ask === "none";
    equal(ask_is_missing, false);
    if (ask === "none") {
        return;
    }
    const ask_is_cost = is(ask, "equal_to", 3.1);
    equal(ask_is_cost, true);
    const sale = fill_shop_sell(world, 10, 1, firm_good.coffee_beverage);
    const sale_moved = is(sale.moved, "equal_to", true);
    const worker_credits_are_zero = is(worker.credits, "equal_to", 0);
    const shop_credits_are_ten = is(shop.credits, "equal_to", firm_starting_shop_credits);
    const worker_holds_drink = is(firm_stock_quantity(worker, firm_good.coffee_beverage), "equal_to", 1);
    const shop_holds_no_drink = is(firm_stock_quantity(shop, firm_good.coffee_beverage), "equal_to", 0);
    equal(sale_moved, true);
    equal(worker_credits_are_zero, true);
    equal(shop_credits_are_ten, true);
    equal(worker_holds_drink, true);
    equal(shop_holds_no_drink, true);
});

test("worker_who_cannot_afford_the_cup_is_denied", () => {
    const shop = init_firm_shop(10);
    const seller = init_firm_worker(1);
    const poor_worker = init_firm_worker(2);
    seed_worker_stock(seller, firm_good.coffee, 1);
    seed_worker_stock(seller, firm_good.mug, 1);
    seed_worker_stock(seller, firm_good.hot_water, 1);
    const world = init_firm_world([shop, seller, poor_worker]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    fill_shop_buy(world, 10, 1, firm_good.coffee);
    fill_shop_buy(world, 10, 1, firm_good.mug);
    fill_shop_buy(world, 10, 1, firm_good.hot_water);
    produce_firm_output(world, 10, firm_good.coffee_beverage);
    const sale = fill_shop_sell(world, 10, 2, firm_good.coffee_beverage);
    const sale_denied = is(sale.moved, "equal_to", false);
    const deny_is_credit = is(sale.deny_reason, "equal_to", market_deny_reason.credit_too_low);
    const drink_stays_on_shop = is(firm_stock_quantity(shop, firm_good.coffee_beverage), "equal_to", 1);
    equal(sale_denied, true);
    equal(deny_is_credit, true);
    equal(drink_stays_on_shop, true);
});

test("ask_averages_own_cost_with_other_shop_sell_price", () => {
    const shop = init_firm_shop(10);
    const other_shop = init_firm_shop(11);
    const worker = init_firm_worker(1);
    seed_worker_stock(worker, firm_good.coffee, 1);
    seed_worker_stock(worker, firm_good.mug, 1);
    seed_worker_stock(worker, firm_good.hot_water, 1);
    other_shop.output_asks.push({
        resource_id: firm_good.coffee_beverage,
        price: 5,
    });
    const world = init_firm_world([shop, other_shop, worker]);
    plan_shop_buy_offers(world, 10, firm_good.coffee_beverage);
    fill_shop_buy(world, 10, 1, firm_good.coffee);
    fill_shop_buy(world, 10, 1, firm_good.mug);
    fill_shop_buy(world, 10, 1, firm_good.hot_water);
    const production = produce_firm_output(world, 10, firm_good.coffee_beverage);
    const cost_is_three = is(production.cost, "equal_to", 3);
    const ask = shop_ask_price(world, 10, firm_good.coffee_beverage);
    equal(cost_is_three, true);
    const ask_is_missing = ask === "none";
    equal(ask_is_missing, false);
    if (ask === "none") {
        return;
    }
    const ask_is_four = is(ask, "equal_to", 4);
    equal(ask_is_four, true);
});

test("produce_sassy_costs_last_paid_times_recipe_counts", () => {
    const shop = init_firm_shop(10);
    const worker = init_firm_worker(1);
    worker.stocks.push({ resource_id: firm_good.sun, quantity: 3 });
    worker.stocks.push({ resource_id: firm_good.breeze, quantity: 3 });
    worker.stocks.push({ resource_id: firm_good.fun, quantity: 3 });
    const world = init_firm_world([shop, worker]);
    plan_shop_buy_offers(world, 10, firm_good.sassy);
    let sun_index = 0;
    while (is(sun_index, "lower_than", 3)) {
        plan_shop_buy_offers(world, 10, firm_good.sassy);
        fill_shop_buy(world, 10, 1, firm_good.sun);
        fill_shop_buy(world, 10, 1, firm_good.breeze);
        fill_shop_buy(world, 10, 1, firm_good.fun);
        sun_index = sun_index + 1;
    }
    const production = produce_firm_output(world, 10, firm_good.sassy);
    const produced = is(production.produced, "equal_to", true);
    const cost_is_nine = is(production.cost, "equal_to", 9);
    equal(produced, true);
    equal(cost_is_nine, true);
});
