import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { init_operations_ledger } from "../../11_market/ledger";
import { quoting_operation } from "../../11_market/quoting_operation";
import { resolve_operation } from "../../11_market/resolve_operation";
import {
    market_credit_kind,
    market_door,
    market_ledger_source,
    market_shop_kind,
    market_side,
    market_visitor,
} from "../../11_market/types";
import type { market_agent_type, market_ledger_filter_type, market_world_type, operation_intent_type } from "../../11_market/types";

function worker_with_sun(id: number, sun_quantity: number, maximum: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.worker,
        good_will_credit: 0,
        stocks: [
            {
                resource_id: "sun",
                quantity: sun_quantity,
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

function supply_base(
    id: number,
    team_id: market_agent_type["team_id"],
    sun_quantity: number,
    maximum: number,
    ledger_filters: market_ledger_filter_type[],
): market_agent_type {
    return {
        id,
        team_id,
        shop_kind: market_shop_kind.base,
        good_will_credit: 0,
        stocks: [
            {
                resource_id: "sun",
                quantity: sun_quantity,
            },
        ],
        maximum,
        profiles: [
            {
                visitors: market_visitor.same_team,
                resources: "all",
                door: market_door.credit,
                credit: {
                    kind: market_credit_kind.supply_and_demand,
                    ledger_filters,
                },
                write: true,
            },
        ],
    };
}

function transformer_store(id: number): market_agent_type {
    return {
        id,
        team_id: "P1",
        shop_kind: market_shop_kind.transformer,
        good_will_credit: 0,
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

function worker_with_water(id: number, water_quantity: number): market_agent_type {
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
        maximum: 10,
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

function world_with(agents: market_agent_type[]): market_world_type {
    return {
        agents,
        operations_ledger: init_operations_ledger(),
    };
}

function sell_sun_intent(operator_id: number, station_id: number): operation_intent_type {
    return {
        operator_id,
        station_id,
        side: market_side.sell,
        resource_id: "sun",
    };
}

function station_filter(): market_ledger_filter_type[] {
    return [
        {
            source: market_ledger_source.station,
            quantity: 1,
        },
    ];
}

function team_filter(): market_ledger_filter_type[] {
    return [
        {
            source: market_ledger_source.team,
            quantity: 1,
        },
    ];
}

function map_filter(): market_ledger_filter_type[] {
    return [
        {
            source: market_ledger_source.map,
            quantity: 1,
        },
    ];
}

test("second_quote_after_resolve_is_not_the_frozen_first_price", () => {
    const worker = worker_with_sun(1, 2, 10);
    const base = supply_base(10, "P1", 0, 40, station_filter());
    const world = world_with([worker, base]);
    const first_quote = quoting_operation(world, sell_sun_intent(1, 10));
    resolve_operation(world, sell_sun_intent(1, 10));
    const second_quote = quoting_operation(world, sell_sun_intent(1, 10));
    const prices_are_different = is(second_quote.current_price, "equal_to", first_quote.current_price);
    equal(prices_are_different, false);
});

test("selling_sun_into_a_base_lowers_the_next_sell_price", () => {
    const worker = worker_with_sun(1, 2, 10);
    const base = supply_base(10, "P1", 0, 40, station_filter());
    const world = world_with([worker, base]);
    const first_quote = quoting_operation(world, sell_sun_intent(1, 10));
    resolve_operation(world, sell_sun_intent(1, 10));
    const second_quote = quoting_operation(world, sell_sun_intent(1, 10));
    const first_price_is_one = is(first_quote.current_price, "equal_to", 1);
    const second_price_is_half = is(second_quote.current_price, "equal_to", 0.5);
    const second_is_lower = is(second_quote.current_price, "lower_than", first_quote.current_price);
    equal(first_price_is_one, true);
    equal(second_price_is_half, true);
    equal(second_is_lower, true);
});

test("two_bases_with_different_shelves_quote_different_prices", () => {
    const worker = worker_with_sun(1, 1, 10);
    const empty_base = supply_base(10, "P1", 0, 40, station_filter());
    const stocked_base = supply_base(11, "P1", 1, 40, station_filter());
    const world = world_with([worker, empty_base, stocked_base]);
    const empty_quote = quoting_operation(world, sell_sun_intent(1, 10));
    const stocked_quote = quoting_operation(world, sell_sun_intent(1, 11));
    const empty_price_is_one = is(empty_quote.current_price, "equal_to", 1);
    const stocked_price_is_half = is(stocked_quote.current_price, "equal_to", 0.5);
    equal(empty_price_is_one, true);
    equal(stocked_price_is_half, true);
});

test("team_filter_reads_team_shelves_not_only_this_store", () => {
    const worker = worker_with_sun(1, 1, 10);
    const empty_base = supply_base(10, "P1", 0, 40, team_filter());
    const teammate_base = supply_base(11, "P1", 1, 40, station_filter());
    const world = world_with([worker, empty_base, teammate_base]);
    const quote = quoting_operation(world, sell_sun_intent(1, 10));
    const price_is_half = is(quote.current_price, "equal_to", 0.5);
    equal(price_is_half, true);
});

test("map_filter_is_stubbed_and_ignores_spawners", () => {
    const worker = worker_with_sun(1, 1, 10);
    const base = supply_base(10, "P1", 0, 40, map_filter());
    const foreign_base = supply_base(11, "P2", 9, 40, station_filter());
    const spawner = free_spawner(12, 9);
    const world = world_with([worker, base, foreign_base, spawner]);
    const quote = quoting_operation(world, sell_sun_intent(1, 10));
    const price_is_one = is(quote.current_price, "equal_to", 1);
    equal(price_is_one, true);
});

test("transformer_fixed_price_does_not_move_when_stock_moves", () => {
    const worker = worker_with_water(1, 2);
    const transformer = transformer_store(10);
    const world = world_with([worker, transformer]);
    const first_quote = quoting_operation(world, {
        operator_id: 1,
        station_id: 10,
        side: market_side.sell,
        resource_id: "water",
    });
    resolve_operation(world, {
        operator_id: 1,
        station_id: 10,
        side: market_side.sell,
        resource_id: "water",
    });
    const second_quote = quoting_operation(world, {
        operator_id: 1,
        station_id: 10,
        side: market_side.sell,
        resource_id: "water",
    });
    const first_price_is_one = is(first_quote.current_price, "equal_to", 1);
    const second_price_is_one = is(second_quote.current_price, "equal_to", 1);
    equal(first_price_is_one, true);
    equal(second_price_is_one, true);
});

test("available_quantity_is_shelf_math_not_a_projected_n", () => {
    const worker = worker_with_sun(1, 4, 10);
    const base = supply_base(10, "P1", 0, 40, station_filter());
    const world = world_with([worker, base]);
    const quote = quoting_operation(world, sell_sun_intent(1, 10));
    const available_is_four = is(quote.available_quantity, "equal_to", 4);
    const price_is_one = is(quote.current_price, "equal_to", 1);
    equal(available_is_four, true);
    equal(price_is_one, true);
});
