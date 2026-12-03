import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { init_operations_ledger, query_operation_lines } from "../../11_market/ledger";
import { quoting_operation } from "../../11_market/quoting_operation";
import { resolve_operation } from "../../11_market/resolve_operation";
import { scoring_agent } from "../../11_market/scoring_agent";
import { market_credit_kind, market_deny_reason, market_door, market_shop_kind, market_side, market_visitor } from "../../11_market/types";
import type { market_agent_type, market_resource_id_type, market_world_type, operation_intent_type } from "../../11_market/types";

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

function stock_of(agent: market_agent_type, resource_id: market_resource_id_type): number {
    for (const entry of agent.stocks) {
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return entry.quantity;
        }
    }
    return 0;
}

test("sell_one_water_at_a_transformer_moves_stock_and_snaps_one", () => {
    const worker = worker_agent(1, 1, 10);
    const transformer = transformer_store(10, 0, 1, 10);
    const world = world_with([worker, transformer]);
    const resolution = resolve_operation(world, sell_water_intent(1, 10));
    const moved_is_true = is(resolution.moved, "equal_to", true);
    const snapped_price_is_one = is(resolution.snapped_price, "equal_to", 1);
    const written_is_true = is(resolution.written, "equal_to", true);
    const worker_water_is_zero = is(stock_of(worker, "water"), "equal_to", 0);
    const transformer_water_is_one = is(stock_of(transformer, "water"), "equal_to", 1);
    equal(moved_is_true, true);
    equal(snapped_price_is_one, true);
    equal(written_is_true, true);
    equal(worker_water_is_zero, true);
    equal(transformer_water_is_one, true);
});

test("sell_one_water_raises_this_agent_credit_by_one", () => {
    const worker = worker_agent(1, 1, 10);
    const transformer = transformer_store(10, 0, 1, 10);
    const world = world_with([worker, transformer]);
    resolve_operation(world, sell_water_intent(1, 10));
    const score = scoring_agent(world, 1, 10);
    const credit_is_one = is(score.credit, "equal_to", 1);
    equal(credit_is_one, true);
});

test("buy_one_hot_water_after_sell_moves_stock_and_spends_credit", () => {
    const worker = worker_agent(1, 1, 10);
    const transformer = transformer_store(10, 0, 1, 10);
    const world = world_with([worker, transformer]);
    resolve_operation(world, sell_water_intent(1, 10));
    const resolution = resolve_operation(world, buy_hot_water_intent(1, 10));
    const score = scoring_agent(world, 1, 10);
    const moved_is_true = is(resolution.moved, "equal_to", true);
    const transformer_hot_water_is_zero = is(stock_of(transformer, "hot_water"), "equal_to", 0);
    const worker_hot_water_is_one = is(stock_of(worker, "hot_water"), "equal_to", 1);
    const credit_is_zero = is(score.credit, "equal_to", 0);
    equal(moved_is_true, true);
    equal(transformer_hot_water_is_zero, true);
    equal(worker_hot_water_is_one, true);
    equal(credit_is_zero, true);
});

test("fail_does_not_move_stock_or_write_the_ledger", () => {
    const worker = worker_agent(1, 0, 10);
    const transformer = transformer_store(10, 0, 1, 10);
    const world = world_with([worker, transformer]);
    const resolution = resolve_operation(world, buy_hot_water_intent(1, 10));
    const lines = query_operation_lines(world.operations_ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const moved_is_false = is(resolution.moved, "equal_to", false);
    const written_is_false = is(resolution.written, "equal_to", false);
    const deny_is_credit_too_low = is(resolution.deny_reason, "equal_to", market_deny_reason.credit_too_low);
    const transformer_hot_water_is_one = is(stock_of(transformer, "hot_water"), "equal_to", 1);
    const ledger_is_empty = is(lines.length, "equal_to", 0);
    equal(moved_is_false, true);
    equal(written_is_false, true);
    equal(deny_is_credit_too_low, true);
    equal(transformer_hot_water_is_one, true);
    equal(ledger_is_empty, true);
});

test("sell_with_empty_credit_still_moves", () => {
    const worker = worker_agent(1, 1, 10);
    const transformer = transformer_store(10, 0, 0, 10);
    const world = world_with([worker, transformer]);
    const resolution = resolve_operation(world, sell_water_intent(1, 10));
    const moved_is_true = is(resolution.moved, "equal_to", true);
    const worker_water_is_zero = is(stock_of(worker, "water"), "equal_to", 0);
    equal(moved_is_true, true);
    equal(worker_water_is_zero, true);
});

test("free_sun_spawner_buy_moves_without_writing_or_scoring", () => {
    const worker = worker_agent(1, 0, 10);
    const spawner = free_spawner(10, 1);
    const world = world_with([worker, spawner]);
    const resolution = resolve_operation(world, {
        operator_id: 1,
        station_id: 10,
        side: market_side.buy,
        resource_id: "sun",
    });
    const score = scoring_agent(world, 1, 10);
    const lines = query_operation_lines(world.operations_ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const moved_is_true = is(resolution.moved, "equal_to", true);
    const written_is_false = is(resolution.written, "equal_to", false);
    const worker_sun_is_one = is(stock_of(worker, "sun"), "equal_to", 1);
    const spawner_sun_is_zero = is(stock_of(spawner, "sun"), "equal_to", 0);
    const credit_is_zero = is(score.credit, "equal_to", 0);
    const ledger_is_empty = is(lines.length, "equal_to", 0);
    equal(moved_is_true, true);
    equal(written_is_false, true);
    equal(worker_sun_is_one, true);
    equal(spawner_sun_is_zero, true);
    equal(credit_is_zero, true);
    equal(ledger_is_empty, true);
});

test("resolve_snaps_the_quote_current_price", () => {
    const worker = worker_agent(1, 1, 10);
    const transformer = transformer_store(10, 0, 0, 10);
    const world = world_with([worker, transformer]);
    const quote = quoting_operation(world, sell_water_intent(1, 10));
    const resolution = resolve_operation(world, sell_water_intent(1, 10));
    const lines = query_operation_lines(world.operations_ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const snap_matches_quote = is(resolution.snapped_price, "equal_to", quote.current_price);
    const line_matches_quote = is(lines[0].snapped_price, "equal_to", quote.current_price);
    equal(snap_matches_quote, true);
    equal(line_matches_quote, true);
});

test("ten_resolves_are_ten_ones", () => {
    const worker = worker_agent(1, 10, 10);
    const transformer = transformer_store(10, 0, 0, 20);
    const world = world_with([worker, transformer]);
    let resolve_index = 0;
    while (is(resolve_index, "lower_than", 10)) {
        resolve_operation(world, sell_water_intent(1, 10));
        resolve_index = resolve_index + 1;
    }
    const lines = query_operation_lines(world.operations_ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const eleventh = resolve_operation(world, sell_water_intent(1, 10));
    const worker_water_is_zero = is(stock_of(worker, "water"), "equal_to", 0);
    const transformer_water_is_ten = is(stock_of(transformer, "water"), "equal_to", 10);
    const line_count_is_ten = is(lines.length, "equal_to", 10);
    const eleventh_did_not_move = is(eleventh.moved, "equal_to", false);
    equal(worker_water_is_zero, true);
    equal(transformer_water_is_ten, true);
    equal(line_count_is_ten, true);
    equal(eleventh_did_not_move, true);
});
