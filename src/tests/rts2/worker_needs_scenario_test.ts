import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { rts2_craft_skill_ids, rts2_craft_speedup } from "../../07_data/skills/skill_catalog";
import { empty_manager, spawn_bag_unit, test_rng } from "./support/rts2_test_world";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_crafter } from "../../04_builders/with_rts2_crafter";
import { with_location } from "../../04_builders/with_location";
import { with_rts2_mana_generator } from "../../04_builders/with_rts2_mana_generator";
import { rts2_craft_system } from "../../09_systems/rts2_craft_system";
import { rts2_hours_to_ticks } from "../../03_helpers/rts2/rts2_clock";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { sim_config } from "../../../sim_config";

type manager_type = ReturnType<typeof empty_manager>;

function crafting_worker(manager: manager_type, bag: Partial<Record<rts2_resource_id_type, number>>) {
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 360),
        with_rts2_duty("civilian", ["harvester"], null),
        with_rts2_skills([...rts2_craft_skill_ids]),
        with_rts2_crafter({ slot_cap: 360, thread_count: 1, auto_skill_id: "brew_coffee", provides: [] }),
    );
    stamp_self_desire_rows(worker, "civilian");
    Object.assign(worker.components.mana!, bag);
    return worker;
}

function spawn_spot(manager: manager_type, resource_id: rts2_resource_id_type, x: number) {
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

function run_craft_hours(manager: manager_type, hours: number) {
    const ticks = rts2_hours_to_ticks(hours);
    for (let i = 0; i < ticks; i++) {
        rts2_craft_system.update(manager, test_rng(), i);
    }
}

// The scene Adrian saw: plenty for coffee, but a remedy she cannot finish (no herb, no honey)
// holds all her hot water, so no coffee is ever brewed.
test("a_stuck_remedy_does_not_stop_her_coffee", () => {
    const manager = empty_manager();
    const worker = crafting_worker(manager, {
        sun: 24, coffee_beverage: 0, sassy: 1, fruit: 22, juice: 10, cake: 5,
        hot_water: 3, coffee: 3, mug: 3,
    });
    // One brew's time: recipes run rts2_craft_speedup times faster than their listed hour.
    run_craft_hours(manager, 1 / rts2_craft_speedup);
    equal(get_property(worker, "components.mana.coffee_beverage"), 1);
});

// She has the sun and the breeze for a sassy, and 2 of the 3 fun.
// The third fun finishes a sassy, so it must beat a plain stock wish like water.
// Her bag is sized for needs at a quarter of today's pace, so the test runs at that pace (need speed 1).
test("the_last_missing_ingredient_takes_the_worth_of_its_craft", () => {
    const need_speed_before = sim_config.rts2.need_speed_multiplier;
    sim_config.rts2.need_speed_multiplier = 1;
    try {
        const manager = empty_manager();
        const worker = crafting_worker(manager, {
            sun: 60, breeze: 3, fun: 2, coffee_beverage: 16, fruit: 80, juice: 40, cake: 20, remedy: 1,
            // Her snack, calm, clean and joy needs are partly covered too (her bag holds 360), so the sassy is still the loudest.
            berry: 40, tea: 14, soap: 7, picnic: 3,
        });
        const fun_spot = spawn_spot(manager, "fun", 10);
        spawn_spot(manager, "water", 10);
        const proposal = evaluate_self_harvest(manager, worker, test_rng(), 0);
        equal(get_property(proposal, "goal.target_id"), fun_spot.id);
    } finally {
        sim_config.rts2.need_speed_multiplier = need_speed_before;
    }
});
