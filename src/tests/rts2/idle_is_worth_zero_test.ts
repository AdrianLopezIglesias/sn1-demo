import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { goal_score, idle_goal_score } from "../../01_types/goal_score";
import { idle_proposal } from "../../01_types/rts2/rts2_resolver";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { with_banking } from "../../04_builders/with_banking";
import { with_brain } from "../../04_builders/with_brain";
import { with_goal } from "../../04_builders/with_goal";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_inner } from "../../04_builders/with_rts2_inner";
import { with_team } from "../../04_builders/with_team";
import { inner_resolvers_for } from "../../07_data/identities/identity_catalog";
import { goal_system_definition } from "../../09_systems/goal_system";
import { empty_manager, spawn_sun_source, test_rng } from "./support/rts2_test_world";

test("idle_proposal_is_worth_zero", () => {
    const proposal = idle_proposal();
    equal(is(proposal.score, "equal_to", 0), true);
    equal(is(proposal.goal.score, "equal_to", 0), true);
    equal(is(idle_goal_score, "equal_to", 0), true);
});

// A worker with no sun, a distance weight of 20, and the only sun spot 4000 pixels away:
// her trip scores almost nothing (about 1e-8), and she starts idle with a score of 50 left by some handler.
// Idle is still worth 0, so the tiny trip wins.
test("a_nearly_worthless_trip_still_beats_idle", () => {
    const manager = empty_manager();
    const worker = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(800),
        with_goal(),
        with_brain("rts2"),
        with_rts2_inner(inner_resolvers_for("civilian")),
        with_rts2_duty("civilian", ["harvester"], null),
        with_banking(4, 20),
    );
    stamp_self_desire_rows(worker, "civilian");
    worker.components.goal = { type: "idle", assigner: "ai", status: "progress", score: goal_score(50) };
    const far_sun = spawn_sun_source(manager, 4000, 0, 5);

    new goal_system_definition().update(manager, test_rng(), 6);

    equal(get_property(worker, "components.goal.type"), "pickMana");
    equal(get_property(worker, "components.goal.target_id"), far_sun.id);
    const score = Number(get_property(worker, "components.goal.score"));
    equal(is(score, "larger_than", 0), true);
    equal(is(score, "lower_than", 0.001), true);
});
