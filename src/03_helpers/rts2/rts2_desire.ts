import type { entity_type } from "../../01_types/entity";
import type {
    desire_pick_plan_type,
    desire_row_type,
    desire_seed_type,
    desire_source_type,
} from "../../01_types/rts2/desire_table";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { desire_seeds_from_knobs, unit_knobs_for_identity } from "./rts2_desire_knobs";
import { any_of } from "../sn1/any_of";
import { is } from "../sn1/is";
import { get_property } from "../sn1/get_property";
import { is_array, is_missing, is_number, is_string } from "../sn1/is";
import { not } from "../sn1/not";

export function copy_resource_ids(value: unknown): rts2_resource_id_type[] | null {
    if (not(is_array(value))) {
        return null;
    }
    let listed_ids: unknown[] = [];
    if (is_array(value)) {
        listed_ids = value;
    }
    const copied: rts2_resource_id_type[] = [];
    for (const listed_id of listed_ids) {
        if (not(is_string(listed_id))) {
            return null;
        }
        copied.push(listed_id as rts2_resource_id_type);
    }
    const copied_is_empty = is(copied.length, "lower_or_equal_than", 0);
    if (copied_is_empty) {
        return null;
    }
    return copied;
}

export function desire_haul_resource_id(resource_ids: readonly rts2_resource_id_type[]): rts2_resource_id_type | null {
    const haul_resource_id = get_property(resource_ids, "0");
    if (not(is_string(haul_resource_id))) {
        return null;
    }
    return haul_resource_id as rts2_resource_id_type;
}

export function desire_lists_resource(resource_ids: readonly rts2_resource_id_type[], resource_id: unknown): boolean {
    for (const listed_id of resource_ids) {
        const resource_matches = is(listed_id, "equal_to", resource_id);
        if (resource_matches) {
            return true;
        }
    }
    return false;
}

export function held_resource_amount(entity: entity_type, resource_id: string): number {
    const amount = get_property(entity, "components.mana." + resource_id, 0);
    if (not(is_number(amount))) {
        return 0;
    }
    return Number(amount);
}

export function held_resource_ids_amount(entity: entity_type, resource_ids: readonly rts2_resource_id_type[]): number {
    let held_amount = 0;
    for (const resource_id of resource_ids) {
        held_amount = held_amount + held_resource_amount(entity, resource_id);
    }
    return held_amount;
}

export function desire_rows_from_seeds(
    beneficiary_id: number,
    source: desire_source_type,
    seeds: readonly desire_seed_type[],
): desire_row_type[] {
    const rows: desire_row_type[] = [];
    for (const seed of seeds) {
        const resource_ids = copy_resource_ids(seed.resource_ids);
        if (is_missing(resource_ids)) {
            continue;
        }
        rows.push({
            beneficiary_id,
            resource_ids,
            quantity: seed.quantity,
            priority: seed.priority,
            source,
        });
    }
    return rows;
}

export function self_desire_rows_for_identity(
    identity: identity_id_type,
    beneficiary_id: number,
    unit: entity_type | null = null,
): desire_row_type[] {
    const seeds = desire_seeds_from_knobs(unit_knobs_for_identity(unit, identity));
    return desire_rows_from_seeds(beneficiary_id, "self", seeds);
}

export function copy_desire_row(row: unknown): desire_row_type | null {
    const beneficiary_id = get_property(row, "beneficiary_id");
    if (not(is_number(beneficiary_id))) {
        return null;
    }
    const resource_ids = copy_resource_ids(get_property(row, "resource_ids"));
    if (is_missing(resource_ids)) {
        return null;
    }
    const quantity = get_property(row, "quantity");
    if (not(is_number(quantity))) {
        return null;
    }
    const priority = get_property(row, "priority");
    if (not(is_number(priority))) {
        return null;
    }
    const source = get_property(row, "source");
    const source_is_self = is(source, "equal_to", "self");
    const source_is_director = is(source, "equal_to", "director");
    const source_is_user = is(source, "equal_to", "user");
    const source_is_known = any_of(source_is_self, source_is_director, source_is_user);
    if (not(source_is_known)) {
        return null;
    }
    const row_beneficiary_id = Number(beneficiary_id);
    const row_quantity = Number(quantity);
    const row_priority = Number(priority);
    return {
        beneficiary_id: row_beneficiary_id,
        resource_ids,
        quantity: row_quantity,
        priority: row_priority,
        source: source as desire_source_type,
    };
}

export function unit_desire_rows(unit: entity_type): desire_row_type[] {
    const rows = get_property(unit, "components.desire_table.rows");
    let listed_rows: unknown[] = [];
    if (is_array(rows)) {
        listed_rows = rows;
    }
    const copied: desire_row_type[] = [];
    for (const row of listed_rows) {
        const copied_row = copy_desire_row(row);
        if (is_missing(copied_row)) {
            continue;
        }
        copied.push(copied_row);
    }
    return copied;
}

export function replace_desire_source(unit: entity_type, source: desire_source_type, rows: readonly desire_row_type[]): void {
    const table_is_missing = is_missing(unit, "components.desire_table");
    if (table_is_missing) {
        unit.components.desire_table = {
            rows: [],
        };
    }
    const kept: desire_row_type[] = [];
    const current_rows = unit_desire_rows(unit);
    for (const row of current_rows) {
        const source_is_replaced = is(row.source, "equal_to", source);
        if (source_is_replaced) {
            continue;
        }
        kept.push(row);
    }
    for (const row of rows) {
        const resource_ids = copy_resource_ids(row.resource_ids);
        if (is_missing(resource_ids)) {
            continue;
        }
        kept.push({
            beneficiary_id: row.beneficiary_id,
            resource_ids,
            quantity: row.quantity,
            priority: row.priority,
            source: row.source,
        });
    }
    unit.components.desire_table = {
        rows: kept,
    };
}

export function stamp_self_desire_rows(unit: entity_type, identity: identity_id_type): void {
    const rows = self_desire_rows_for_identity(identity, unit.id, unit);
    replace_desire_source(unit, "self", rows);
}

export function keep_floor(self_rows: readonly desire_row_type[], resource_id: unknown, target_priority: number): number {
    let keep_quantity = 0;
    for (const row of self_rows) {
        const resource_matches = desire_lists_resource(row.resource_ids, resource_id);
        if (not(resource_matches)) {
            continue;
        }
        const row_beats_target = is(row.priority, "larger_than", target_priority);
        if (not(row_beats_target)) {
            continue;
        }
        const quantity_is_higher = is(row.quantity, "larger_than", keep_quantity);
        if (quantity_is_higher) {
            keep_quantity = row.quantity;
        }
    }
    return keep_quantity;
}

export function give_quantity(
    self_rows: readonly desire_row_type[],
    target_row: desire_row_type,
    self_held: number,
    target_held: number,
): number {
    const haul_resource_id = desire_haul_resource_id(target_row.resource_ids);
    if (is_missing(haul_resource_id)) {
        return 0;
    }
    const target_priority = target_row.priority;
    const keep_quantity = keep_floor(self_rows, haul_resource_id, target_priority);
    let extra_quantity = self_held - keep_quantity;
    const extra_is_below_zero = is(extra_quantity, "lower_than", 0);
    if (extra_is_below_zero) {
        extra_quantity = 0;
    }
    const extra_is_empty = is(extra_quantity, "lower_or_equal_than", 0);
    if (extra_is_empty) {
        return 0;
    }
    let deficit_quantity = target_row.quantity - target_held;
    const deficit_is_below_zero = is(deficit_quantity, "lower_than", 0);
    if (deficit_is_below_zero) {
        deficit_quantity = 0;
    }
    const target_is_closed = is(deficit_quantity, "lower_or_equal_than", 0);
    if (target_is_closed) {
        return 0;
    }
    const keep_is_zero = is(keep_quantity, "equal_to", 0);
    if (keep_is_zero) {
        return extra_quantity;
    }
    const extra_fits_deficit = is(extra_quantity, "lower_or_equal_than", deficit_quantity);
    if (extra_fits_deficit) {
        return extra_quantity;
    }
    return deficit_quantity;
}

export function self_want_quantity(rows: readonly desire_row_type[], beneficiary_id: number, resource_id: unknown): number {
    let want_quantity = 0;
    for (const row of rows) {
        const beneficiary_matches = is(row.beneficiary_id, "equal_to", beneficiary_id);
        if (not(beneficiary_matches)) {
            continue;
        }
        const resource_matches = desire_lists_resource(row.resource_ids, resource_id);
        if (not(resource_matches)) {
            continue;
        }
        const quantity_is_higher = is(row.quantity, "larger_than", want_quantity);
        if (quantity_is_higher) {
            want_quantity = row.quantity;
        }
    }
    return want_quantity;
}

export function self_pick_plan(
    rows: readonly desire_row_type[],
    beneficiary_id: number,
    resource_id: unknown,
    held_amount: number,
): desire_pick_plan_type | null {
    let highest_unsatisfied_quantity = 0;
    let most_urgent_priority = 0;
    let has_open_row = false;
    for (const row of rows) {
        const beneficiary_matches = is(row.beneficiary_id, "equal_to", beneficiary_id);
        if (not(beneficiary_matches)) {
            continue;
        }
        const resource_matches = desire_lists_resource(row.resource_ids, resource_id);
        if (not(resource_matches)) {
            continue;
        }
        const row_is_closed = is(held_amount, "larger_or_equal_than", row.quantity);
        if (row_is_closed) {
            continue;
        }
        has_open_row = true;
        const quantity_is_higher = is(row.quantity, "larger_than", highest_unsatisfied_quantity);
        if (quantity_is_higher) {
            highest_unsatisfied_quantity = row.quantity;
        }
        const priority_is_higher = is(row.priority, "larger_than", most_urgent_priority);
        if (priority_is_higher) {
            most_urgent_priority = row.priority;
        }
    }
    if (not(has_open_row)) {
        return null;
    }
    const pick_amount = highest_unsatisfied_quantity - held_amount;
    const pick_amount_is_empty = is(pick_amount, "lower_or_equal_than", 0);
    if (pick_amount_is_empty) {
        return null;
    }
    return {
        amount: pick_amount,
        priority: most_urgent_priority,
    };
}
