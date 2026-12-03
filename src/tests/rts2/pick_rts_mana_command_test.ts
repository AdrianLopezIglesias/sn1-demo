import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_goal } from "../../04_builders/with_goal";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { pick_rts_mana_command } from "../../05_commands/pick_rts_mana_command";
import { pick_resource_proposal } from "../../03_helpers/rts2/rts2_resource_harvest";
import { goal_score } from "../../01_types/goal_score";
import { empty_manager, spawn_sun_source, test_rng } from "./support/rts2_test_world";

test("pick_proposal_carries_the_cargo_amount", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_location(0, 0, 0), with_mana(40));
    const proposal = pick_resource_proposal(unit, { id: 4, resource_id: "sun", dist: 1 }, 7, goal_score(40));
    const goal_type = get_property(proposal.goal, "type");
    const first_id = get_property(proposal.goal, "cargo.0.resource_id");
    const first_amount = get_property(proposal.goal, "cargo.0.amount");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const cargo_is_sun = is(first_id, "equal_to", "sun");
    const amount_is_seven = is(first_amount, "equal_to", 7);
    equal(goal_is_pick, true);
    equal(cargo_is_sun, true);
    equal(amount_is_seven, true);
});

test("pick_command_ignores_a_spawner_that_is_not_on_the_cargo", () => {
    const manager = empty_manager();
    const spawner = spawn_sun_source(manager, 0, 0, 8);
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: spawner.id,
            resource_id: "water",
            cargo: [{ resource_id: "water", amount: 3 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: spawner.id,
    });
    const held_sun = get_property(unit, "components.mana.sun", 0);
    const spawner_stored = get_property(spawner, "components.rts2_mana_generator.stored", 0);
    const sun_untouched = is(held_sun, "equal_to", 0);
    const spawner_untouched = is(spawner_stored, "equal_to", 8);
    equal(sun_untouched, true);
    equal(spawner_untouched, true);
});

test("pick_command_honors_resolver_amount_on_a_spawner", () => {
    const manager = empty_manager();
    const spawner = spawn_sun_source(manager, 0, 0, 8);
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: spawner.id,
            resource_id: "sun",
            cargo: [{ resource_id: "sun", amount: 3 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: spawner.id,
    });
    const held_sun = get_property(unit, "components.mana.sun", 0);
    const spawner_stored = get_property(spawner, "components.rts2_mana_generator.stored", 0);
    const sun_taken = is(held_sun, "equal_to", 3);
    const spawner_left = is(spawner_stored, "equal_to", 5);
    equal(sun_taken, true);
    equal(spawner_left, true);
});
