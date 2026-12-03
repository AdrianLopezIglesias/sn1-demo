import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { use_unit_skill_command } from "../../05_commands/use_unit_skill_command";
import { rts2_craft_skill_ids } from "../../07_data/skills/skill_catalog";
import { empty_manager, set_held_sun, spawn_bag_unit, test_rng } from "./support/rts2_test_world";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import { with_location } from "../../04_builders/with_location";
import { with_rts2_mana_generator } from "../../04_builders/with_rts2_mana_generator";
import { spawn_transformer } from "../../08_spwaners/spawn_rts2_crafter";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_crafter } from "../../04_builders/with_rts2_crafter";
import { rts2_craft_system } from "../../09_systems/rts2_craft_system";
import { rts2_hours_to_ticks } from "../../03_helpers/rts2/rts2_clock";
import { crafter_is_station } from "../../03_helpers/rts2/rts2_crafter";

test("brew_coffee_is_a_learnable_skill", () => {
    const skills = [...rts2_craft_skill_ids];
    equal(skills.includes("brew_coffee"), true);
});

test("worker_brews_coffee_from_own_bag", () => {
    const manager = empty_manager();
    const worker = pipe(spawn_bag_unit(manager, 0, 0, 10), with_rts2_skills([...rts2_craft_skill_ids]));
    const bag = worker.components.mana;
    if (bag) {
        bag.hot_water = 1;
        bag.coffee = 1;
        bag.mug = 1;
    }
    use_unit_skill_command.execute(manager, test_rng(), 0, { unit_id: worker.id, skill_id: "brew_coffee" });
    equal(get_property(worker, "components.mana.coffee_beverage"), 1);
    equal(get_property(worker, "components.mana.coffee"), 0);
    equal(get_property(worker, "components.mana.hot_water"), 0);
    equal(get_property(worker, "components.mana.mug"), 0);
});

test("worker_without_ingredients_brews_nothing", () => {
    const manager = empty_manager();
    const worker = pipe(spawn_bag_unit(manager, 0, 0, 10), with_rts2_skills([...rts2_craft_skill_ids]));
    const bag = worker.components.mana;
    if (bag) {
        bag.coffee = 1;
    }
    use_unit_skill_command.execute(manager, test_rng(), 0, { unit_id: worker.id, skill_id: "brew_coffee" });
    equal(get_property(worker, "components.mana.coffee_beverage", 0), 0);
    equal(get_property(worker, "components.mana.coffee"), 1);
});

// A worker who brews her own coffee, heating her own water.
function coffee_maker(manager: ReturnType<typeof empty_manager>) {
    return pipe(spawn_bag_unit(manager, 0, 0, 20), with_rts2_skills(["brew_coffee", "heat_water"]));
}

test("worker_goes_for_coffee_beans_on_its_own", () => {
    const manager = empty_manager();
    const worker = coffee_maker(manager);
    stamp_self_desire_rows(worker, "civilian");
    set_held_sun(worker, 10);
    const beans = pipe(
        manager.spawn(),
        with_location(10, 0, 0),
        with_rts2_mana_generator({
            resource_id: "coffee",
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
    equal(get_property(proposal, "goal.target_id"), beans.id);
});

function spawn_source(manager: ReturnType<typeof empty_manager>, resource_id: "water", x: number) {
    return pipe(
        manager.spawn(),
        with_location(x, 0, 0),
        with_rts2_mana_generator({
            resource_id,
            kind: "slow",
            spawn_rate_hours: 1,
            max_storage: 10,
            spawn_quantity: 1,
            spawn_progress: 0,
            stored: 3,
        }),
    );
}

function worker_who_only_lacks_hot_water(manager: ReturnType<typeof empty_manager>) {
    const worker = coffee_maker(manager);
    stamp_self_desire_rows(worker, "civilian");
    const bag = worker.components.mana;
    if (bag) {
        bag.sun = 10;
        bag.coffee = 1;
        bag.mug = 1;
        bag.coffee_beverage = 2;
        bag.sassy = 2;
    }
    return worker;
}

test("worker_fetches_water_when_heater_is_empty", () => {
    const manager = empty_manager();
    const worker = worker_who_only_lacks_hot_water(manager);
    spawn_transformer(manager, 50, 0);
    const well = spawn_source(manager, "water", 20);
    const proposal = evaluate_self_harvest(manager, worker, test_rng(), 0);
    equal(proposal.goal.type, "pickMana");
    equal(get_property(proposal, "goal.target_id"), well.id);
});

function brewing_worker(manager: ReturnType<typeof empty_manager>) {
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 20),
        with_rts2_duty("civilian", ["harvester"], null),
        with_rts2_skills([...rts2_craft_skill_ids]),
        with_rts2_crafter({ slot_cap: 20, thread_count: 1, auto_skill_id: "brew_coffee", provides: [] }),
    );
    stamp_self_desire_rows(worker, "civilian");
    const bag = worker.components.mana;
    if (bag) {
        bag.hot_water = 1;
        bag.coffee = 1;
        bag.mug = 1;
    }
    return worker;
}

function run_craft_hours(manager: ReturnType<typeof empty_manager>, hours: number) {
    const ticks = rts2_hours_to_ticks(hours);
    for (let i = 0; i < ticks; i++) {
        rts2_craft_system.update(manager, test_rng(), i);
    }
}

test("worker_brews_its_own_coffee_within_an_hour", () => {
    const manager = empty_manager();
    const worker = brewing_worker(manager);
    run_craft_hours(manager, 1);
    equal(get_property(worker, "components.mana.coffee_beverage"), 1);
    equal(get_property(worker, "components.mana.coffee"), 0);
    equal(get_property(worker, "components.mana.mug"), 0);
    equal(get_property(worker, "components.mana.hot_water"), 0);
});

test("worker_is_not_a_station", () => {
    const manager = empty_manager();
    const worker = brewing_worker(manager);
    const heater = spawn_transformer(manager, 50, 0);
    equal(crafter_is_station(worker), false);
    equal(crafter_is_station(heater), true);
});

test("civilian_knows_heat_water", () => {
    equal([...rts2_craft_skill_ids].includes("heat_water"), true);
});

test("worker_heats_water_with_heat_from_its_bag", () => {
    const manager = empty_manager();
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 20),
        with_rts2_duty("civilian", ["harvester"], null),
        with_rts2_skills([...rts2_craft_skill_ids]),
        with_rts2_crafter({ slot_cap: 20, thread_count: 1, auto_skill_id: "brew_coffee", provides: [] }),
    );
    stamp_self_desire_rows(worker, "civilian");
    const bag = worker.components.mana;
    if (bag) {
        bag.water = 1;
        bag.heat = 1;
        // Juice is consumed, so it outranks hot water for the one water. She already has her juice.
        bag.juice = 10;
    }
    run_craft_hours(manager, 1);
    equal(get_property(worker, "components.mana.hot_water"), 1);
    equal(get_property(worker, "components.mana.water"), 0);
    equal(get_property(worker, "components.mana.heat"), 0);
});

test("worker_picks_heat_to_heat_her_own_water", () => {
    const manager = empty_manager();
    const worker = coffee_maker(manager);
    stamp_self_desire_rows(worker, "civilian");
    set_held_sun(worker, 10);
    const heat = pipe(
        manager.spawn(),
        with_location(10, 0, 0),
        with_rts2_mana_generator({
            resource_id: "heat",
            kind: "medium",
            spawn_rate_hours: 6,
            max_storage: 6,
            spawn_quantity: 3,
            spawn_progress: 0,
            stored: 3,
        }),
    );
    const proposal = evaluate_self_harvest(manager, worker, test_rng(), 0);
    // She heats her own water, so heat is one of her needs, picked from a heat spot.
    equal(get_property(proposal, "goal.resource_id"), "heat");
    equal(get_property(proposal, "goal.target_id"), heat.id);
});
