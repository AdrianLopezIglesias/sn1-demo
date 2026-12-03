import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { rts2_director_profile_ids } from "../../01_types/rts2/rts2_director";
import { director } from "../../07_data/director/profiles";

test("next_director_pack_assigns_basic_inventory_management", () => {
    const steps = director.packs[rts2_director_profile_ids.next];
    const first_step = steps[0];
    const step_count = steps.length;
    const has_one_step = is(step_count, "equal_to", 1);
    const first_is_assign = is(first_step, "equal_to", "assign_basic_inventory_management");
    equal(has_one_step, true);
    equal(first_is_assign, true);
});
