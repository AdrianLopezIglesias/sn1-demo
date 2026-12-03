import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { add_operation_line, init_operations_ledger } from "../../11_market/ledger";
import { scoring_agent } from "../../11_market/scoring_agent";
import { market_credit_kind, market_door, market_shop_kind, market_side, market_visitor } from "../../11_market/types";
import type { market_agent_type, market_world_type, operation_line_type } from "../../11_market/types";

function operation_line(
    operator_id: number,
    station_id: number,
    side: market_side,
    resource_id: operation_line_type["resource_id"],
    snapped_price: number,
): operation_line_type {
    return {
        operator_id,
        station_id,
        side,
        resource_id,
        quantity: 1,
        snapped_price,
    };
}

function transformer_store(id: number, good_will_credit: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.transformer,
        good_will_credit,
        stocks: [],
        maximum: 10,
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

function credit_base(id: number, good_will_credit: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.base,
        good_will_credit,
        stocks: [],
        maximum: 40,
        profiles: [
            {
                visitors: market_visitor.same_team,
                resources: "all",
                door: market_door.credit,
                credit: {
                    kind: market_credit_kind.fixed,
                    prices: [
                        {
                            side: market_side.sell,
                            resource_id: "sun",
                            price: 1,
                        },
                    ],
                },
                write: true,
            },
        ],
    };
}

function free_spawner(id: number): market_agent_type {
    return {
        id,
        team_id: "unowned",
        shop_kind: market_shop_kind.spawner,
        good_will_credit: 4,
        stocks: [],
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

function closed_store(id: number, good_will_credit: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.worker,
        good_will_credit,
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

function world_with(agents: market_agent_type[]): market_world_type {
    return {
        agents,
        operations_ledger: init_operations_ledger(),
    };
}

test("store_door_free_credit_is_zero_even_if_the_ledger_has_lines", () => {
    const store = free_spawner(10);
    const world = world_with([store]);
    add_operation_line(world.operations_ledger, operation_line(1, 10, market_side.sell, "sun", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_zero = is(score.credit, "equal_to", 0);
    const agent_is_one = is(score.agent_id, "equal_to", 1);
    const store_is_ten = is(score.store_id, "equal_to", 10);
    equal(credit_is_zero, true);
    equal(agent_is_one, true);
    equal(store_is_ten, true);
});

test("store_door_closed_credit_is_zero", () => {
    const store = closed_store(10, 4);
    const world = world_with([store]);
    add_operation_line(world.operations_ledger, operation_line(1, 10, market_side.sell, "sun", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_zero = is(score.credit, "equal_to", 0);
    equal(credit_is_zero, true);
});

test("store_door_credit_is_not_zero_when_good_will_says_otherwise", () => {
    const store = transformer_store(10, 0.25);
    const world = world_with([store]);
    const score = scoring_agent(world, 1, 10);
    const credit_is_point_two_five = is(score.credit, "equal_to", 0.25);
    equal(credit_is_point_two_five, true);
});

test("credit_fixed_empty_ledger_equals_store_good_will", () => {
    const store = transformer_store(10, 0.1);
    const world = world_with([store]);
    const score = scoring_agent(world, 1, 10);
    const credit_is_point_one = is(score.credit, "equal_to", 0.1);
    equal(credit_is_point_one, true);
});

test("credit_fixed_this_agent_sold_water_at_one_adds_one", () => {
    const store = transformer_store(10, 0);
    const world = world_with([store]);
    add_operation_line(world.operations_ledger, operation_line(1, 10, market_side.sell, "water", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_one = is(score.credit, "equal_to", 1);
    equal(credit_is_one, true);
});

test("credit_fixed_this_agent_bought_hot_water_at_one_subtracts_one", () => {
    const store = transformer_store(10, 0);
    const world = world_with([store]);
    add_operation_line(world.operations_ledger, operation_line(1, 10, market_side.buy, "hot_water", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_minus_one = is(score.credit, "equal_to", -1);
    equal(credit_is_minus_one, true);
});

test("credit_fixed_another_agent_sold_water_at_the_same_store_does_not_move_this_credit", () => {
    const store = transformer_store(10, 0.1);
    const world = world_with([store]);
    add_operation_line(world.operations_ledger, operation_line(2, 10, market_side.sell, "water", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_point_one = is(score.credit, "equal_to", 0.1);
    equal(credit_is_point_one, true);
});

test("credit_fixed_this_agent_sold_water_at_another_team_transformer_moves_this_credit", () => {
    const store = transformer_store(10, 0.1);
    const other_store = transformer_store(11, 0.4);
    const world = world_with([store, other_store]);
    add_operation_line(world.operations_ledger, operation_line(1, 11, market_side.sell, "water", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_one_point_one = is(score.credit, "equal_to", 1.1);
    equal(credit_is_one_point_one, true);
});

test("credit_fixed_this_agent_sold_water_at_another_team_does_not_move_this_credit", () => {
    const store = transformer_store(10, 0.1);
    const other_store = transformer_store(11, 0.4);
    other_store.team_id = "P2";
    const world = world_with([store, other_store]);
    add_operation_line(world.operations_ledger, operation_line(1, 11, market_side.sell, "water", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_point_one = is(score.credit, "equal_to", 0.1);
    equal(credit_is_point_one, true);
});

test("credit_at_one_base_includes_sells_at_another_team_base", () => {
    const first_base = credit_base(20, 0);
    const second_base = credit_base(21, 0);
    const world = world_with([first_base, second_base]);
    add_operation_line(world.operations_ledger, operation_line(1, 21, market_side.sell, "sun", 1));
    const score = scoring_agent(world, 1, 20);
    const credit_is_one = is(score.credit, "equal_to", 1);
    equal(credit_is_one, true);
});

test("two_transformers_different_good_will_give_two_credits", () => {
    const first_store = transformer_store(10, 0.1);
    const second_store = transformer_store(11, 0.4);
    const world = world_with([first_store, second_store]);
    const first_score = scoring_agent(world, 1, 10);
    const second_score = scoring_agent(world, 1, 11);
    const first_credit_is_point_one = is(first_score.credit, "equal_to", 0.1);
    const second_credit_is_point_four = is(second_score.credit, "equal_to", 0.4);
    equal(first_credit_is_point_one, true);
    equal(second_credit_is_point_four, true);
});

test("base_credit_fold_does_not_include_transformer_lines", () => {
    const transformer = transformer_store(10, 0);
    const base = credit_base(20, 0);
    const world = world_with([transformer, base]);
    add_operation_line(world.operations_ledger, operation_line(1, 10, market_side.sell, "water", 1));
    add_operation_line(world.operations_ledger, operation_line(1, 20, market_side.sell, "sun", 1));
    const score = scoring_agent(world, 1, 20);
    const credit_is_one = is(score.credit, "equal_to", 1);
    equal(credit_is_one, true);
});

test("transformer_credit_fold_does_not_include_base_lines", () => {
    const transformer = transformer_store(10, 0);
    const base = credit_base(20, 0);
    const world = world_with([transformer, base]);
    add_operation_line(world.operations_ledger, operation_line(1, 10, market_side.sell, "water", 1));
    add_operation_line(world.operations_ledger, operation_line(1, 20, market_side.sell, "sun", 1));
    const score = scoring_agent(world, 1, 10);
    const credit_is_one = is(score.credit, "equal_to", 1);
    equal(credit_is_one, true);
});
