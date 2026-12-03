import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { add_operation_line, init_operations_ledger, query_operation_lines } from "../../11_market/ledger";
import { market_deny_reason, market_side } from "../../11_market/types";
import type { ledger_query_criteria_type, operation_line_type } from "../../11_market/types";

function any_criteria(): ledger_query_criteria_type {
    return {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    };
}

function sell_sun_line(operator_id: number, station_id: number, snapped_price: number): operation_line_type {
    return {
        operator_id,
        station_id,
        side: market_side.sell,
        resource_id: "sun",
        quantity: 1,
        snapped_price,
    };
}

test("init_query_any_is_empty", () => {
    const ledger = init_operations_ledger();
    const lines = query_operation_lines(ledger, any_criteria());
    const length_is_zero = is(lines.length, "equal_to", 0);
    equal(length_is_zero, true);
});

test("add_one_sell_sun_line_comes_back_on_query_any", () => {
    const ledger = init_operations_ledger();
    const write = add_operation_line(ledger, sell_sun_line(1, 10, 0.68));
    const lines = query_operation_lines(ledger, any_criteria());
    const written_is_true = is(write.written, "equal_to", true);
    const deny_reason_is_none = is(write.deny_reason, "equal_to", market_deny_reason.none);
    const length_is_one = is(lines.length, "equal_to", 1);
    const operator_is_one = is(lines[0].operator_id, "equal_to", 1);
    const station_is_ten = is(lines[0].station_id, "equal_to", 10);
    const side_is_sell = is(lines[0].side, "equal_to", market_side.sell);
    const resource_is_sun = is(lines[0].resource_id, "equal_to", "sun");
    const quantity_is_one = is(lines[0].quantity, "equal_to", 1);
    const snapped_price_is_point_six_eight = is(lines[0].snapped_price, "equal_to", 0.68);
    equal(written_is_true, true);
    equal(deny_reason_is_none, true);
    equal(length_is_one, true);
    equal(operator_is_one, true);
    equal(station_is_ten, true);
    equal(side_is_sell, true);
    equal(resource_is_sun, true);
    equal(quantity_is_one, true);
    equal(snapped_price_is_point_six_eight, true);
});

test("query_by_operator_id_returns_only_that_operator", () => {
    const ledger = init_operations_ledger();
    add_operation_line(ledger, sell_sun_line(1, 10, 0.68));
    add_operation_line(ledger, sell_sun_line(2, 10, 0.66));
    const lines = query_operation_lines(ledger, {
        operator_id: 1,
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const length_is_one = is(lines.length, "equal_to", 1);
    const operator_is_one = is(lines[0].operator_id, "equal_to", 1);
    equal(length_is_one, true);
    equal(operator_is_one, true);
});

test("query_by_station_id_returns_only_that_store", () => {
    const ledger = init_operations_ledger();
    add_operation_line(ledger, sell_sun_line(1, 10, 0.68));
    add_operation_line(ledger, sell_sun_line(1, 11, 0.5));
    const lines = query_operation_lines(ledger, {
        operator_id: "any",
        station_id: 10,
        side: "any",
        resource_id: "any",
    });
    const length_is_one = is(lines.length, "equal_to", 1);
    const station_is_ten = is(lines[0].station_id, "equal_to", 10);
    equal(length_is_one, true);
    equal(station_is_ten, true);
});

test("query_by_side_buy_returns_no_sell_lines", () => {
    const ledger = init_operations_ledger();
    add_operation_line(ledger, sell_sun_line(1, 10, 0.68));
    const lines = query_operation_lines(ledger, {
        operator_id: "any",
        station_id: "any",
        side: market_side.buy,
        resource_id: "any",
    });
    const length_is_zero = is(lines.length, "equal_to", 0);
    equal(length_is_zero, true);
});

test("query_by_resource_id_water_returns_no_sun_lines", () => {
    const ledger = init_operations_ledger();
    add_operation_line(ledger, sell_sun_line(1, 10, 0.68));
    const lines = query_operation_lines(ledger, {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "water",
    });
    const length_is_zero = is(lines.length, "equal_to", 0);
    equal(length_is_zero, true);
});

test("query_miss_is_empty", () => {
    const ledger = init_operations_ledger();
    add_operation_line(ledger, sell_sun_line(1, 10, 0.68));
    const lines = query_operation_lines(ledger, {
        operator_id: 99,
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const length_is_zero = is(lines.length, "equal_to", 0);
    equal(length_is_zero, true);
});

test("add_does_not_mutate_the_line_that_was_passed_in", () => {
    const ledger = init_operations_ledger();
    const operation_line = sell_sun_line(1, 10, 0.68);
    add_operation_line(ledger, operation_line);
    operation_line.snapped_price = 0.01;
    operation_line.operator_id = 99;
    const lines = query_operation_lines(ledger, any_criteria());
    const snapped_price_is_point_six_eight = is(lines[0].snapped_price, "equal_to", 0.68);
    const operator_is_one = is(lines[0].operator_id, "equal_to", 1);
    equal(snapped_price_is_point_six_eight, true);
    equal(operator_is_one, true);
});
