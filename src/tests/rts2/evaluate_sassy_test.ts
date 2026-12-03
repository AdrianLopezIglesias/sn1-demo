import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { inner_panic_score, product_goal_score } from "../../03_helpers/ai/product_goal_score";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { desire_knob_hunger, unit_knobs_for_identity } from "../../03_helpers/rts2/rts2_desire_knobs";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_team } from "../../04_builders/with_team";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import { goal_score } from "../../01_types/goal_score";
import { empty_manager, test_rng } from "./support/rts2_test_world";

test("sassy_idles_when_the_pack_already_has_one", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_mana(20), with_rts2_duty("civilian", ["harvester"], null));
    stamp_self_desire_rows(unit, "civilian");
    const bag = unit.components.mana;
    if (bag) {
        bag.sassy = 2;
    }
    const base = pipe(manager.spawn(), with_location(10, 0, 0), with_controllable("P1", 1), with_mana(100));
    const base_bag = base.components.mana;
    if (base_bag) {
        base_bag.sassy = 2;
    }
    const proposal = evaluate_self_harvest(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("sassy_fills_to_enough_from_the_base_when_the_pack_is_empty", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_mana(20), with_rts2_duty("civilian", ["harvester"], null));
    stamp_self_desire_rows(unit, "civilian");
    const base = pipe(manager.spawn(), with_location(10, 0, 0), with_controllable("P1", 1), with_mana(100));
    const base_bag = base.components.mana;
    if (base_bag) {
        base_bag.sassy = 2;
    }
    const proposal = evaluate_self_harvest(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const resource_id = get_property(proposal.goal, "resource_id");
    const target_id = get_property(proposal.goal, "target_id");
    const pick_amount = get_property(proposal.goal, "cargo.0.amount");
    // Her sassy knob comes from her week: she wants up to her enough.
    const sassy_knob = unit_knobs_for_identity(unit, "civilian").find((knob) => knob.resource_id === "sassy")!;
    // The trip is worth at least her first sassy on its own.
    const one_sassy_score = product_goal_score(inner_panic_score, 10, desire_knob_hunger(sassy_knob, 0), 1, 0);
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_sassy = is(resource_id, "equal_to", "sassy");
    const picks_the_base = is(target_id, "equal_to", base.id);
    const amount_is_one = is(pick_amount, "equal_to", sassy_knob.enough);
    const score_is_product = proposal.score >= goal_score(one_sassy_score);
    equal(goal_is_pick, true);
    equal(picks_sassy, true);
    equal(picks_the_base, true);
    equal(amount_is_one, true);
    equal(score_is_product, true);
});
