import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { init_operations_ledger, query_operation_lines } from "../../11_market/ledger";
import { quoting_operation } from "../../11_market/quoting_operation";
import { market_credit_kind, market_deny_reason, market_door, market_shop_kind, market_side, market_visitor } from "../../11_market/types";
import type { ledger_query_criteria_type, market_agent_type, market_world_type, operation_intent_type } from "../../11_market/types";

function any_criteria(): ledger_query_criteria_type {
    return {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    };
}

function transformer_store(id: number, good_will_credit: number, hot_water_quantity: number, maximum: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.transformer,
        good_will_credit,
        stocks: [
            {
                resource_id: "hot_water",
                quantity: hot_water_quantity,
            },
        ],
        maximum,
        profiles: [
            {
                visitors: market_visitor.any,
                resources: ["water", "hot_water"],
                door: market_door.credit,
                credit: {
                    kind: market_credit_kind.fixed,
                    prices: [
                        {
                            side: market_side.sell,
                            resource_id: "water",
                            price: 1,
                        },
                        {
                            side: market_side.buy,
                            resource_id: "hot_water",
                            price: 1,
                        },
                    ],
                },
                write: true,
            },
        ],
    };
}

function free_spawner(id: number, sun_quantity: number): market_agent_type {
    return {
        id,
        team_id: "unowned",
        shop_kind: market_shop_kind.spawner,
        good_will_credit: 0,
        stocks: [
            {
                resource_id: "sun",
                quantity: sun_quantity,
            },
        ],
        maximum: 8,
        profiles: [
            {
                visitors: market_visitor.any,
                resources: ["sun"],
                door: market_door.free,
                credit: "none",
                write: false,
            },
        ],
    };
}

function closed_store(id: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.worker,
        good_will_credit: 4,
        stocks: [],
        maximum: 4,
        profiles: [
            {
                visitors: market_visitor.any,
                resources: "all",
                door: market_door.closed,
                credit: "none",
                write: false,
            },
        ],
    };
}

function worker_agent(id: number, water_quantity: number, maximum: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.worker,
        good_will_credit: 0,
        stocks: [
            {
                resource_id: "water",
                quantity: water_quantity,
            },
        ],
        maximum,
        profiles: [
            {
                visitors: market_visitor.any,
                resources: "all",
                door: market_door.closed,
                credit: "none",
                write: false,
            },
        ],
    };
}

function world_with(agents: market_agent_type[]): market_world_type {
    return {
        agents,
        operations_ledger: init_operations_ledger(),
    };
}

function sell_water_intent(operator_id: number, station_id: number): operation_intent_type {
    return {
        operator_id,
        station_id,
        side: market_side.sell,
        resource_id: "water",
    };
}

function buy_hot_water_intent(operator_id: number, station_id: number): operation_intent_type {
    return {
        operator_id,
        station_id,
        side: market_side.buy,
        resource_id: "hot_water",
    };
}

test("sell_available_quantity_is_the_smaller_of_operator_stock_and_station_space", () => {
    const worker = worker_agent(1, 4, 10);
    const transformer = transformer_store(10, 0, 0, 2);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, sell_water_intent(1, 10));
    const available_is_one = is(quote.available_quantity, "equal_to", 1);
    const allowed_is_true = is(quote.allowed, "equal_to", true);
    equal(available_is_one, true);
    equal(allowed_is_true, true);
});

test("buy_available_quantity_is_the_smaller_of_station_stock_and_operator_space", () => {
    const worker = worker_agent(1, 0, 3);
    const transformer = transformer_store(10, 1, 5, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, buy_hot_water_intent(1, 10));
    const available_is_three = is(quote.available_quantity, "equal_to", 3);
    const allowed_is_true = is(quote.allowed, "equal_to", true);
    equal(available_is_three, true);
    equal(allowed_is_true, true);
});

test("sell_with_operator_holding_none_is_not_allowed", () => {
    const worker = worker_agent(1, 0, 10);
    const transformer = transformer_store(10, 0, 0, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, sell_water_intent(1, 10));
    const available_is_zero = is(quote.available_quantity, "equal_to", 0);
    const allowed_is_false = is(quote.allowed, "equal_to", false);
    const deny_is_operator_has_none = is(quote.deny_reason, "equal_to", market_deny_reason.operator_has_none);
    equal(available_is_zero, true);
    equal(allowed_is_false, true);
    equal(deny_is_operator_has_none, true);
});

test("buy_with_station_holding_none_is_not_allowed", () => {
    const worker = worker_agent(1, 0, 10);
    const transformer = transformer_store(10, 1, 0, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, buy_hot_water_intent(1, 10));
    const available_is_zero = is(quote.available_quantity, "equal_to", 0);
    const allowed_is_false = is(quote.allowed, "equal_to", false);
    const deny_is_station_has_none = is(quote.deny_reason, "equal_to", market_deny_reason.station_has_none);
    equal(available_is_zero, true);
    equal(allowed_is_false, true);
    equal(deny_is_station_has_none, true);
});

test("closed_door_available_quantity_is_zero", () => {
    const worker = worker_agent(1, 4, 10);
    const store = closed_store(10);
    const world = world_with([worker, store]);
    const quote = quoting_operation(world, sell_water_intent(1, 10));
    const available_is_zero = is(quote.available_quantity, "equal_to", 0);
    const allowed_is_false = is(quote.allowed, "equal_to", false);
    const deny_is_door_closed = is(quote.deny_reason, "equal_to", market_deny_reason.door_closed);
    equal(available_is_zero, true);
    equal(allowed_is_false, true);
    equal(deny_is_door_closed, true);
});

test("transformer_sell_water_current_price_is_one", () => {
    const worker = worker_agent(1, 4, 10);
    const transformer = transformer_store(10, 0, 0, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, sell_water_intent(1, 10));
    const price_is_one = is(quote.current_price, "equal_to", 1);
    const door_is_credit = is(quote.door, "equal_to", market_door.credit);
    equal(price_is_one, true);
    equal(door_is_credit, true);
});

test("transformer_buy_hot_water_current_price_is_one", () => {
    const worker = worker_agent(1, 0, 10);
    const transformer = transformer_store(10, 1, 2, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, buy_hot_water_intent(1, 10));
    const price_is_one = is(quote.current_price, "equal_to", 1);
    const door_is_credit = is(quote.door, "equal_to", market_door.credit);
    equal(price_is_one, true);
    equal(door_is_credit, true);
});

test("sun_spawner_free_current_price_is_zero", () => {
    const worker = worker_agent(1, 0, 10);
    const spawner = free_spawner(10, 3);
    const world = world_with([worker, spawner]);
    const quote = quoting_operation(world, {
        operator_id: 1,
        station_id: 10,
        side: market_side.buy,
        resource_id: "sun",
    });
    const price_is_zero = is(quote.current_price, "equal_to", 0);
    const door_is_free = is(quote.door, "equal_to", market_door.free);
    const allowed_is_true = is(quote.allowed, "equal_to", true);
    equal(price_is_zero, true);
    equal(door_is_free, true);
    equal(allowed_is_true, true);
});

test("closed_door_still_returns_a_quote", () => {
    const worker = worker_agent(1, 4, 10);
    const store = closed_store(10);
    const world = world_with([worker, store]);
    const quote = quoting_operation(world, sell_water_intent(1, 10));
    const allowed_is_false = is(quote.allowed, "equal_to", false);
    const door_is_closed = is(quote.door, "equal_to", market_door.closed);
    equal(allowed_is_false, true);
    equal(door_is_closed, true);
});

test("buy_with_credit_under_price_is_credit_too_low", () => {
    const worker = worker_agent(1, 0, 10);
    const transformer = transformer_store(10, 0, 1, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, buy_hot_water_intent(1, 10));
    const allowed_is_false = is(quote.allowed, "equal_to", false);
    const deny_is_credit_too_low = is(quote.deny_reason, "equal_to", market_deny_reason.credit_too_low);
    equal(allowed_is_false, true);
    equal(deny_is_credit_too_low, true);
});

test("buy_with_credit_beating_price_is_allowed", () => {
    const worker = worker_agent(1, 0, 10);
    const transformer = transformer_store(10, 1, 1, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, buy_hot_water_intent(1, 10));
    const allowed_is_true = is(quote.allowed, "equal_to", true);
    equal(allowed_is_true, true);
});

test("sell_does_not_fail_credit_too_low", () => {
    const worker = worker_agent(1, 1, 10);
    const transformer = transformer_store(10, 0, 0, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, sell_water_intent(1, 10));
    const allowed_is_true = is(quote.allowed, "equal_to", true);
    const deny_is_none = is(quote.deny_reason, "equal_to", market_deny_reason.none);
    equal(allowed_is_true, true);
    equal(deny_is_none, true);
});

test("quoting_leaves_ledger_length_unchanged", () => {
    const worker = worker_agent(1, 4, 10);
    const transformer = transformer_store(10, 0, 0, 10);
    const world = world_with([worker, transformer]);
    quoting_operation(world, sell_water_intent(1, 10));
    const lines = query_operation_lines(world.operations_ledger, any_criteria());
    const length_is_zero = is(lines.length, "equal_to", 0);
    equal(length_is_zero, true);
});

test("quoting_leaves_stocks_unchanged", () => {
    const worker = worker_agent(1, 4, 10);
    const transformer = transformer_store(10, 0, 0, 10);
    const world = world_with([worker, transformer]);
    quoting_operation(world, sell_water_intent(1, 10));
    const worker_water_is_four = is(worker.stocks[0].quantity, "equal_to", 4);
    const transformer_hot_water_is_zero = is(transformer.stocks[0].quantity, "equal_to", 0);
    equal(worker_water_is_four, true);
    equal(transformer_hot_water_is_zero, true);
});
