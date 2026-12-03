import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import { inner_panic_score, product_goal_score } from "../../03_helpers/ai/product_goal_score";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { goal_score } from "../../01_types/goal_score";
import { empty_manager, set_held_sun, spawn_bag_unit, spawn_sun_source, test_rng } from "./support/rts2_test_world";

test("sun_kissed_idle_when_unit_has_no_bag", () => {
    const manager = empty_manager();
    const unit = manager.spawn();
    const proposal = evaluate_self_harvest(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("sun_kissed_idle_when_unit_has_no_location", () => {
    const manager = empty_manager();
    const unit = spawn_bag_unit(manager, 0, 0, 20);
    delete unit.components.location;
    const proposal = evaluate_self_harvest(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("sun_kissed_idle_when_no_sun_source", () => {
    const manager = empty_manager();
    const unit = spawn_bag_unit(manager, 0, 0, 20);
    stamp_self_desire_rows(unit, "civilian");
    set_held_sun(unit, 5);
    const proposal = evaluate_self_harvest(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("sun_kissed_idle_when_bag_is_full", () => {
    const manager = empty_manager();
    const unit = spawn_bag_unit(manager, 0, 0, 0);
    stamp_self_desire_rows(unit, "civilian");
    spawn_sun_source(manager, 10, 0, 8);
    const proposal = evaluate_self_harvest(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});
