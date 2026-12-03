import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { is_missing } from "../../03_helpers/sn1/is";
import { give_quantity, keep_floor, self_pick_plan } from "../../03_helpers/rts2/rts2_desire";
import type { desire_row_type } from "../../01_types/rts2/desire_table";

const self_sun_need: desire_row_type = {
    beneficiary_id: 1,
    resource_ids: ["sun"],
    quantity: 4,
    priority: 20,
    source: "self",
};

const self_sun_comfort: desire_row_type = {
    beneficiary_id: 1,
    resource_ids: ["sun"],
    quantity: 8,
    priority: 14,
    source: "self",
};

const base_sun: desire_row_type = {
    beneficiary_id: 2,
    resource_ids: ["sun"],
    quantity: 10,
    priority: 16,
    source: "director",
};

const base_water: desire_row_type = {
    beneficiary_id: 2,
    resource_ids: ["water"],
    quantity: 2,
    priority: 12,
    source: "director",
};

const self_rows: desire_row_type[] = [self_sun_need, self_sun_comfort];

test("keep_floor_is_need_when_base_priority_beats_comfort", () => {
    const floor = keep_floor(self_rows, "sun", 16);
    const floor_is_four = is(floor, "equal_to", 4);
    equal(floor_is_four, true);
});

test("give_quantity_keeps_need_sun_and_gives_one_extra", () => {
    const give = give_quantity(self_rows, base_sun, 5, 3);
    const give_is_one = is(give, "equal_to", 1);
    equal(give_is_one, true);
});

test("give_quantity_gives_no_sun_when_need_is_open", () => {
    const give = give_quantity(self_rows, base_sun, 3, 3);
    const give_is_zero = is(give, "equal_to", 0);
    equal(give_is_zero, true);
});

test("give_quantity_dumps_all_water_when_self_keep_is_zero", () => {
    const give = give_quantity(self_rows, base_water, 3, 0);
    const give_is_three = is(give, "equal_to", 3);
    equal(give_is_three, true);
});

test("self_pick_plan_uses_need_priority_and_comfort_quantity", () => {
    const plan = self_pick_plan(self_rows, 1, "sun", 0);
    const plan_is_missing = is_missing(plan);
    equal(plan_is_missing, false);
    if (is_missing(plan)) {
        return;
    }
    const amount_is_eight = is(plan.amount, "equal_to", 8);
    const priority_is_twenty = is(plan.priority, "equal_to", 20);
    equal(amount_is_eight, true);
    equal(priority_is_twenty, true);
});

test("self_pick_plan_uses_comfort_when_need_is_closed", () => {
    const plan = self_pick_plan(self_rows, 1, "sun", 5);
    const plan_is_missing = is_missing(plan);
    equal(plan_is_missing, false);
    if (is_missing(plan)) {
        return;
    }
    const amount_is_three = is(plan.amount, "equal_to", 3);
    const priority_is_fourteen = is(plan.priority, "equal_to", 14);
    equal(amount_is_three, true);
    equal(priority_is_fourteen, true);
});
