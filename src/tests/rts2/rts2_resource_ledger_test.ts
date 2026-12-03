import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import {
    empty_resource_ledger,
    ledger_quantity,
    ledger_with_quantity,
    pair_resource_total,
    resource_held_delta,
    split_resource_total,
} from "../../03_helpers/rts2/rts2_resource_ledger";

test("split_gives_worker_four_and_reserve_three_when_total_is_seven", () => {
    const split = split_resource_total(7, 4, 9);
    const worker_keep_is_four = is(split.worker_keep, "equal_to", 4);
    const reserve_keep_is_three = is(split.reserve_keep, "equal_to", 3);
    equal(worker_keep_is_four, true);
    equal(reserve_keep_is_three, true);
});

test("split_is_the_same_for_the_same_total_whatever_the_current_pile", () => {
    const from_ten_and_two = split_resource_total(pair_resource_total(2, 10), 4, 9);
    const from_five_and_seven = split_resource_total(pair_resource_total(7, 5), 4, 9);
    const worker_keeps_match = is(from_ten_and_two.worker_keep, "equal_to", from_five_and_seven.worker_keep);
    const reserve_keeps_match = is(from_ten_and_two.reserve_keep, "equal_to", from_five_and_seven.reserve_keep);
    const worker_keep_is_four = is(from_ten_and_two.worker_keep, "equal_to", 4);
    const reserve_keep_is_eight = is(from_ten_and_two.reserve_keep, "equal_to", 8);
    equal(worker_keeps_match, true);
    equal(reserve_keeps_match, true);
    equal(worker_keep_is_four, true);
    equal(reserve_keep_is_eight, true);
});

test("split_gives_the_whole_total_to_the_worker_when_the_director_wants_none", () => {
    const split = split_resource_total(7, 4, 0);
    const worker_keep_is_seven = is(split.worker_keep, "equal_to", 7);
    const reserve_keep_is_zero = is(split.reserve_keep, "equal_to", 0);
    equal(worker_keep_is_seven, true);
    equal(reserve_keep_is_zero, true);
});

test("split_gives_the_short_pile_to_the_worker_first", () => {
    const split = split_resource_total(2, 4, 9);
    const worker_keep_is_two = is(split.worker_keep, "equal_to", 2);
    const reserve_keep_is_zero = is(split.reserve_keep, "equal_to", 0);
    equal(worker_keep_is_two, true);
    equal(reserve_keep_is_zero, true);
});

test("delta_picks_two_when_the_worker_holds_two_of_a_seven_pile", () => {
    const delta = resource_held_delta(2, 5, 4, 9);
    const pick_is_two = is(delta.pick_quantity, "equal_to", 2);
    const drop_is_zero = is(delta.drop_quantity, "equal_to", 0);
    const worker_keep_is_four = is(delta.worker_keep, "equal_to", 4);
    const reserve_keep_is_three = is(delta.reserve_keep, "equal_to", 3);
    equal(pick_is_two, true);
    equal(drop_is_zero, true);
    equal(worker_keep_is_four, true);
    equal(reserve_keep_is_three, true);
});

test("delta_drops_four_when_the_worker_holds_eight_of_a_thirteen_pile", () => {
    const delta = resource_held_delta(8, 5, 4, 9);
    const pick_is_zero = is(delta.pick_quantity, "equal_to", 0);
    const drop_is_four = is(delta.drop_quantity, "equal_to", 4);
    equal(pick_is_zero, true);
    equal(drop_is_four, true);
});

test("delta_does_not_drop_when_the_director_wants_none", () => {
    const delta = resource_held_delta(8, 5, 4, 0);
    const drop_is_zero = is(delta.drop_quantity, "equal_to", 0);
    const worker_keep_is_the_pile = is(delta.worker_keep, "equal_to", 13);
    equal(drop_is_zero, true);
    equal(worker_keep_is_the_pile, true);
});

test("ledger_quantity_reads_the_written_entry", () => {
    const ledger = ledger_with_quantity(empty_resource_ledger(), "sun", 9);
    const sun_quantity = ledger_quantity(ledger, "sun");
    const coffee_quantity = ledger_quantity(ledger, "coffee");
    const sun_is_nine = is(sun_quantity, "equal_to", 9);
    const coffee_is_zero = is(coffee_quantity, "equal_to", 0);
    equal(sun_is_nine, true);
    equal(coffee_is_zero, true);
});
