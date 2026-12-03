import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { market_deny_reason } from "./types";
import type { ledger_query_criteria_type, ledger_write_type, operation_line_type, operations_ledger_type } from "./types";

export function init_operations_ledger(): operations_ledger_type {
    return [];
}

export function add_operation_line(ledger: operations_ledger_type, operation_line: operation_line_type): ledger_write_type {
    const stored_line: operation_line_type = {
        operator_id: operation_line.operator_id,
        station_id: operation_line.station_id,
        side: operation_line.side,
        resource_id: operation_line.resource_id,
        quantity: operation_line.quantity,
        snapped_price: operation_line.snapped_price,
    };
    ledger.push(stored_line);
    return {
        written: true,
        deny_reason: market_deny_reason.none,
        line: stored_line,
    };
}

export function query_operation_lines(ledger: operations_ledger_type, criteria: ledger_query_criteria_type): operation_line_type[] {
    const matching_lines: operation_line_type[] = [];
    for (const line of ledger) {
        const operator_is_filtered = is(criteria.operator_id, "different_than", "any");
        const operator_is_different = is(line.operator_id, "different_than", criteria.operator_id);
        const operator_is_rejected = all_of(operator_is_filtered, operator_is_different);
        if (operator_is_rejected) {
            continue;
        }
        const station_is_filtered = is(criteria.station_id, "different_than", "any");
        const station_is_different = is(line.station_id, "different_than", criteria.station_id);
        const station_is_rejected = all_of(station_is_filtered, station_is_different);
        if (station_is_rejected) {
            continue;
        }
        const side_is_filtered = is(criteria.side, "different_than", "any");
        const side_is_different = is(line.side, "different_than", criteria.side);
        const side_is_rejected = all_of(side_is_filtered, side_is_different);
        if (side_is_rejected) {
            continue;
        }
        const resource_is_filtered = is(criteria.resource_id, "different_than", "any");
        const resource_is_different = is(line.resource_id, "different_than", criteria.resource_id);
        const resource_is_rejected = all_of(resource_is_filtered, resource_is_different);
        if (resource_is_rejected) {
            continue;
        }
        matching_lines.push(line);
    }
    return matching_lines;
}
