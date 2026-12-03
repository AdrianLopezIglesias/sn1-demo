import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { pick_cargo_amount } from "../../03_helpers/rts2/rts2_resource_harvest";
import { desire_rows_from_seeds, stamp_self_desire_rows, replace_desire_source } from "../../03_helpers/rts2/rts2_desire";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { evaluate_drop_resources_on_base } from "../../07_data/resolvers/inners/evaluate_drop_resources_on_base";
import { home_desire_seeds } from "../../07_data/director/home_desire_seeds";
import { desire_basic_score, product_goal_score } from "../../03_helpers/ai/product_goal_score";
import { goal_score } from "../../01_types/goal_score";
import { empty_manager, test_rng } from "./support/rts2_test_world";

test("story_two_idles_when_sun_need_is_open_and_bag_has_no_extras", () => {
    const manager = empty_manager();
    const worker = pipe(manager.spawn(), with_location(0, 0, 0), with_mana(40));
    stamp_self_desire_rows(worker, "civilian");
    const worker_bag = worker.components.mana;
    if (worker_bag) {
        worker_bag.sun = 3;
    }
    const base = pipe(manager.spawn(), with_location(10, 0, 0), with_controllable("P1", 1), with_mana(100));
    const base_bag = base.components.mana;
    if (base_bag) {
        base_bag.sun = 3;
    }
    replace_desire_source(worker, "director", desire_rows_from_seeds(base.id, "director", home_desire_seeds));
    const proposal = evaluate_drop_resources_on_base(manager, worker, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});
