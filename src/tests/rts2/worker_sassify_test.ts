import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { get_property } from "../../03_helpers/sn1/get_property";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { rts2_hours_to_ticks } from "../../03_helpers/rts2/rts2_clock";
import { with_mana } from "../../04_builders/with_mana";
import { with_location } from "../../04_builders/with_location";
import { with_rts2_crafter } from "../../04_builders/with_rts2_crafter";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_mana_generator } from "../../04_builders/with_rts2_mana_generator";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import { rts2_craft_skill_ids } from "../../07_data/skills/skill_catalog";
import { rts2_craft_system } from "../../09_systems/rts2_craft_system";
import { empty_manager, spawn_bag_unit, test_rng } from "./support/rts2_test_world";

test("sun_sassification_is_a_learnable_skill", () => {
    equal([...rts2_craft_skill_ids].includes("sun_sassification"), true);
});

function worker_who_only_lacks_breeze(manager: ReturnType<typeof empty_manager>) {
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 100),
        with_rts2_duty("civilian", ["harvester"], null),
        with_rts2_skills([...rts2_craft_skill_ids]),
        with_rts2_crafter({ slot_cap: 100, thread_count: 1, auto_skill_id: "brew_coffee", provides: [] }),
    );
    stamp_self_desire_rows(worker, "civilian");
    const bag = worker.components.mana;
    if (bag) {
        // A full day of everything near her except breeze (no sex, banking 1).
        bag.sun = 30;
        bag.coffee_beverage = 4;
        bag.coffee = 4;
        bag.mug = 4;
        bag.hot_water = 7;
        bag.sassy = 0;
        bag.fun = 3;
    }
    return worker;
}

test("worker_goes_for_breeze_on_her_own", () => {
    const manager = empty_manager();
    const worker = worker_who_only_lacks_breeze(manager);
    const fan = pipe(
        manager.spawn(),
        with_location(10, 0, 0),
        with_rts2_mana_generator({
            resource_id: "breeze",
            kind: "slow",
            spawn_rate_hours: 1,
            max_storage: 10,
            spawn_quantity: 1,
            spawn_progress: 0,
            stored: 3,
        }),
    );
    const proposal = evaluate_self_harvest(manager, worker, test_rng(), 0);
    equal(proposal.goal.type, "pickMana");
    equal(get_property(proposal, "goal.target_id"), fan.id);
});

test("worker_turns_sun_breeze_and_fun_into_sassy_within_an_hour", () => {
    const manager = empty_manager();
    const worker = worker_who_only_lacks_breeze(manager);
    const bag = worker.components.mana;
    if (bag) {
        bag.breeze = 3;
    }
    const ticks = rts2_hours_to_ticks(1);
    for (let i = 0; i < ticks; i++) {
        rts2_craft_system.update(manager, test_rng(), i);
    }
    equal(get_property(worker, "components.mana.sassy"), 1);
    equal(get_property(worker, "components.mana.sun"), 27);
    equal(get_property(worker, "components.mana.breeze"), 0);
    equal(get_property(worker, "components.mana.fun"), 0);
});

test("worker_without_sassy_picks_a_ready_one_before_fun", () => {
    const manager = empty_manager();
    const worker = worker_who_only_lacks_breeze(manager);
    const bag = worker.components.mana;
    if (bag) {
        bag.breeze = 3;
        bag.fun = 0;
    }
    const sassy_station = pipe(
        manager.spawn(),
        with_location(5, 0, 0),
        with_mana(100),
        with_rts2_crafter({ slot_cap: 40, thread_count: 1, auto_skill_id: "sun_sassification", provides: [] }),
    );
    sassy_station.components.mana!.sassy = 5;
    const fun_spot = pipe(
        manager.spawn(),
        with_location(10, 0, 0),
        with_rts2_mana_generator({
            resource_id: "fun",
            kind: "slow",
            spawn_rate_hours: 1,
            max_storage: 10,
            spawn_quantity: 1,
            spawn_progress: 0,
            stored: 3,
        }),
    );
    const proposal = evaluate_self_harvest(manager, worker, test_rng(), 0);
    // Her first sassy is the loudest want she has, so a ready one beats crafting her own.
    equal(proposal.goal.type, "pickMana");
    equal(get_property(proposal, "goal.target_id"), sassy_station.id);
    equal(get_property(proposal, "goal.resource_id"), "sassy");
    equal(fun_spot.id === sassy_station.id, false);
});
