import type {
    resource_held_delta_type,
    resource_ledger_entry_type,
    resource_ledger_type,
    resource_split_type,
} from "../../01_types/rts2/resource_ledger";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { is } from "../sn1/is";
import { not } from "../sn1/not";

export function empty_resource_ledger(): resource_ledger_type {
    return [];
}

export function ledger_quantity(ledger: resource_ledger_type, resource_id: rts2_resource_id_type): number {
    for (const entry of ledger) {
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (not(is_this_resource)) {
            continue;
        }
        let quantity = entry.quantity;
        const quantity_is_below_zero = is(quantity, "lower_than", 0);
        if (quantity_is_below_zero) {
            quantity = 0;
        }
        return quantity;
    }
    return 0;
}

export function ledger_with_quantity(
    ledger: resource_ledger_type,
    resource_id: rts2_resource_id_type,
    quantity: number,
): resource_ledger_type {
    let next_quantity = quantity;
    const quantity_is_below_zero = is(quantity, "lower_than", 0);
    if (quantity_is_below_zero) {
        next_quantity = 0;
    }
    const next_ledger: resource_ledger_entry_type[] = [];
    let found_this_resource = false;
    for (const entry of ledger) {
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            found_this_resource = true;
            next_ledger.push({
                resource_id,
                quantity: next_quantity,
            });
            continue;
        }
        next_ledger.push({
            resource_id: entry.resource_id,
            quantity: entry.quantity,
        });
    }
    if (not(found_this_resource)) {
        next_ledger.push({
            resource_id,
            quantity: next_quantity,
        });
    }
    return next_ledger;
}

export function pair_resource_total(worker_held: number, reserve_held: number): number {
    let safe_worker_held = worker_held;
    const worker_held_is_below_zero = is(worker_held, "lower_than", 0);
    if (worker_held_is_below_zero) {
        safe_worker_held = 0;
    }
    let safe_reserve_held = reserve_held;
    const reserve_held_is_below_zero = is(reserve_held, "lower_than", 0);
    if (reserve_held_is_below_zero) {
        safe_reserve_held = 0;
    }
    return safe_worker_held + safe_reserve_held;
}

export function split_resource_total(total: number, worker_want: number, director_want: number): resource_split_type {
    let safe_total = total;
    const total_is_below_zero = is(total, "lower_than", 0);
    if (total_is_below_zero) {
        safe_total = 0;
    }
    let safe_worker_want = worker_want;
    const worker_want_is_below_zero = is(worker_want, "lower_than", 0);
    if (worker_want_is_below_zero) {
        safe_worker_want = 0;
    }
    let safe_director_want = director_want;
    const director_want_is_below_zero = is(director_want, "lower_than", 0);
    if (director_want_is_below_zero) {
        safe_director_want = 0;
    }
    let worker_keep = safe_total;
    let reserve_keep = 0;
    const director_wants_this_resource = is(safe_director_want, "larger_than", 0);
    if (director_wants_this_resource) {
        worker_keep = safe_worker_want;
    }
    const worker_keep_is_above_total = is(worker_keep, "larger_than", safe_total);
    if (worker_keep_is_above_total) {
        worker_keep = safe_total;
    }
    if (director_wants_this_resource) {
        reserve_keep = safe_total - worker_keep;
    }
    return {
        worker_keep,
        reserve_keep,
    };
}

export function resource_held_delta(
    worker_held: number,
    reserve_held: number,
    worker_want: number,
    director_want: number,
): resource_held_delta_type {
    const total = pair_resource_total(worker_held, reserve_held);
    const split = split_resource_total(total, worker_want, director_want);
    let safe_worker_held = worker_held;
    const worker_held_is_below_zero = is(worker_held, "lower_than", 0);
    if (worker_held_is_below_zero) {
        safe_worker_held = 0;
    }
    let pick_quantity = split.worker_keep - safe_worker_held;
    const pick_is_below_zero = is(pick_quantity, "lower_than", 0);
    if (pick_is_below_zero) {
        pick_quantity = 0;
    }
    let drop_quantity = safe_worker_held - split.worker_keep;
    const drop_is_below_zero = is(drop_quantity, "lower_than", 0);
    if (drop_is_below_zero) {
        drop_quantity = 0;
    }
    return {
        worker_keep: split.worker_keep,
        reserve_keep: split.reserve_keep,
        pick_quantity,
        drop_quantity,
    };
}
