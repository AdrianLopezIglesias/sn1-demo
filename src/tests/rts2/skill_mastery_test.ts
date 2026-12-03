import { test } from "node:test";
import { equal, deepEqual, ok } from "node:assert/strict";
import { pipe } from "remeda";
import type { entity_type } from "../../01_types/entity";
import type { rts2_aptitude_values_type } from "../../01_types/rts2/rts2_aptitude";
import { rng_definition } from "../../02_engine/rng";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { with_rts2_mastery } from "../../04_builders/with_rts2_mastery";
import { with_rts2_aptitudes } from "../../04_builders/with_rts2_aptitudes";
import { with_rts2_crafter } from "../../04_builders/with_rts2_crafter";
import { with_location } from "../../04_builders/with_location";
import {
    can_read_skill,
    craft_speed,
    craft_success_chance,
    grant_skill,
    record_craft_attempt,
    skill_mastery,
    success_ceiling,
} from "../../03_helpers/rts2/rts2_mastery";
import { cover_missing_founder_skills, inherit_skills, roll_founder_skills } from "../../03_helpers/rts2/rts2_skill_genes";
import { needs_plan, type needs_input_type } from "../../03_helpers/rts2/rts2_needs_plan";
import { get_rts2_skill, rts2_craft_skill_ids } from "../../07_data/skills/skill_catalog";
import { mastery_start_success, mastery_success_ceiling } from "../../07_data/skills/mastery";
import { founder_mastery_range, founder_skill_count } from "../../07_data/identities/genetics";
import { rts2_craft_system } from "../../09_systems/rts2_craft_system";
import { create_rts2_recipe_scroll_system } from "../../09_systems/rts2_recipe_scroll_system";
import { spawn_rts2_recipe_scroll } from "../../08_spwaners/spawn_rts2_recipe_scroll";
import { rts2_hours_to_ticks } from "../../03_helpers/rts2/rts2_clock";
import { empty_manager, spawn_bag_unit } from "./support/rts2_test_world";

function aptitudes(value: number): rts2_aptitude_values_type {
    return { working_memory: value, discipline: value, planning: value, fine_motion: value, dexterity: value };
}

function learner(value: number, score: number | null): entity_type {
    const manager = empty_manager();
    const skills = score === null ? [] : (["fire_pot"] as const);
    const mastery = score === null ? {} : { fire_pot: { score, attempts: 0, successes: 0 } };
    return pipe(spawn_bag_unit(manager, 0, 0, 50), with_rts2_aptitudes(aptitudes(value)), with_rts2_skills([...skills]), with_rts2_mastery(mastery));
}

test("a_new_skill_starts_at_3_percent_and_half_speed", () => {
    const worker = learner(1, 0);
    equal(craft_success_chance(worker, "fire_pot"), mastery_start_success);
    equal(craft_speed(worker, "fire_pot"), 0.5);
});

test("a_crafter_without_mastery_always_succeeds_at_usual_speed", () => {
    const manager = empty_manager();
    const station = pipe(spawn_bag_unit(manager, 0, 0, 50), with_rts2_skills(["fire_pot"]));
    equal(craft_success_chance(station, "fire_pot"), 1);
    equal(craft_speed(station, "fire_pot"), 1);
});

test("innate_skills_always_succeed", () => {
    const worker = pipe(learner(0, 0), with_rts2_skills(["make_ovule"]));
    equal(craft_success_chance(worker, "make_ovule"), 1);
});

test("aptitudes_cap_success_however_practiced", () => {
    const clumsy = learner(0, 1000);
    const gifted = learner(1, 1000);
    equal(craft_success_chance(clumsy, "fire_pot"), mastery_success_ceiling.lowest);
    equal(craft_success_chance(gifted, "fire_pot"), mastery_success_ceiling.highest);
    ok(success_ceiling(clumsy, "fire_pot") < success_ceiling(gifted, "fire_pot"));
});

test("every_attempt_counts_and_mastery_grows_on_failures_too", () => {
    const worker = learner(1, 0);
    const rng = new rng_definition(3);
    for (let i = 0; i < 40; i++) record_craft_attempt(rng, worker, "fire_pot", false);
    const mastery = skill_mastery(worker, "fire_pot")!;
    equal(mastery.attempts, 40);
    equal(mastery.successes, 0);
    ok(mastery.score > 0);
});

test("reading_a_recipe_needs_the_skill_minimums", () => {
    const low = learner(0, null);
    const high = learner(1, null);
    equal(can_read_skill(low, "glaze_vase"), false);
    equal(can_read_skill(high, "glaze_vase"), true);
});

test("granting_a_skill_starts_its_mastery_at_zero", () => {
    const worker = learner(1, null);
    equal(grant_skill(worker, "glaze_vase"), true);
    equal(grant_skill(worker, "glaze_vase"), false);
    deepEqual(skill_mastery(worker, "glaze_vase"), { score: 0, attempts: 0, successes: 0 });
});

test("a_founder_starts_with_readable_skills_and_her_innate_one", () => {
    const holder = learner(1, null);
    const birth = roll_founder_skills(new rng_definition(5), holder, ["make_ovule"]);
    equal(birth.skills.length, founder_skill_count + 1);
    ok(birth.skills.includes("make_ovule"));
    equal(birth.mastery.make_ovule, undefined);
    for (const id of birth.skills) {
        if (id !== "make_ovule") ok(birth.mastery[id]!.score >= 10);
    }
});

test("a_dough_crafter_founder_knows_dough_first_and_rolls_the_rest", () => {
    for (let seed = 1; seed < 20; seed++) {
        // Dough first, then her other skills rolled up to the usual count, never dough twice.
        const birth = roll_founder_skills(new rng_definition(seed), learner(1, null), ["make_ovule"], ["knead_dough"]);
        equal(birth.skills[0], "knead_dough");
        equal(birth.skills.length, founder_skill_count + 1);
        equal(birth.skills.filter((id) => id === "knead_dough").length, 1);
        const score = birth.mastery.knead_dough!.score;
        ok(score >= founder_mastery_range.min && score <= founder_mastery_range.max);
    }
    // Even a founder whose aptitudes cannot read it is handed the required skill.
    const clumsy = roll_founder_skills(new rng_definition(3), learner(0, null), [], ["knead_dough"]);
    equal(clumsy.skills[0], "knead_dough");
});

test("a_child_gets_shared_skills_always_and_mastery_at_zero", () => {
    const mother = pipe(learner(1, null), with_rts2_skills(["fire_pot", "saw_plank"]));
    const father = pipe(learner(1, null), with_rts2_skills(["fire_pot", "spin_thread"]));
    for (let seed = 1; seed < 30; seed++) {
        const child = inherit_skills(new rng_definition(seed), mother, father, ["make_pollen"]);
        ok(child.skills.includes("fire_pot"));
        ok(child.skills.includes("make_pollen"));
        ok(!child.skills.includes("bake_cake"));
        equal(child.mastery.fire_pot!.score, 0);
    }
});

function pot_input(held_clay: number, success: number): needs_input_type {
    return {
        needs: [{ resource_id: "pot", importance: 10, too_little: 1 }],
        held: { clay: held_clay, heat: held_clay },
        banking: 1,
        recipes: [get_rts2_skill("fire_pot")!],
        success: { fire_pot: success },
    };
}

test("a_beginner_with_little_clay_still_tries_because_clay_has_no_other_use", () => {
    // Clay is a pure ingredient: she does not eat it, so a failed attempt only costs her practice. That is how she learns.
    const plan = needs_plan(pot_input(2, mastery_start_success));
    equal(plan.crafts[0]?.skill_id, "fire_pot");
});

test("a_beginner_with_a_pile_of_clay_tries_anyway", () => {
    const plan = needs_plan(pot_input(200, mastery_start_success));
    equal(plan.crafts[0]?.skill_id, "fire_pot");
});

test("a_sure_craft_is_never_held_back", () => {
    const plan = needs_plan(pot_input(2, 1));
    equal(plan.crafts[0]?.skill_id, "fire_pot");
});

// Worker 807 from a seed 5 run at tick 9600: she knows press juice at 57%, holds 20 fruit and 10 water, and no juice.
// Her fruit knob counts the fruit behind her juice and cake, so its too little is 41 and its enough 163.
function worker_807_input(held_fruit: number, success: number = 0.57): needs_input_type {
    return {
        needs: [
            { resource_id: "fruit", importance: 18, too_little: 41, enough: 163 },
            { resource_id: "juice", importance: 16, too_little: 11, enough: 52 },
        ],
        held: { fruit: held_fruit, water: 10, juice: 0 },
        banking: 1,
        recipes: [get_rts2_skill("press_juice")!],
        success: { press_juice: success },
    };
}

test("a_worker_with_twenty_fruit_presses_juice_when_she_has_none", () => {
    // Her 20th fruit is still below too little, but it is worth far less than her first juice, so she risks 2.
    const plan = needs_plan(worker_807_input(20));
    equal(plan.crafts[0]?.skill_id, "press_juice");
});

test("a_worker_short_of_fruit_keeps_it_to_eat", () => {
    // Fruit she eats herself does count: with 2 fruit and a 30% chance, her next two fruit are worth more than a likely juice.
    const plan = needs_plan(worker_807_input(2, 0.3));
    equal(plan.crafts.length, 0);
});

test("a_failed_attempt_loses_the_inputs_and_still_counts", () => {
    const manager = empty_manager();
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 50),
        with_rts2_aptitudes(aptitudes(1)),
        with_rts2_skills(["fire_pot"]),
        with_rts2_mastery({ fire_pot: { score: 0, attempts: 0, successes: 0 } }),
        with_rts2_crafter({ slot_cap: 50, thread_count: 1, auto_skill_id: "fire_pot", provides: [] }),
    );
    const thread = worker.components.rts2_crafter!.threads[0]!;
    thread.skill_id = "fire_pot";
    thread.bag = { clay: 2, heat: 1 };
    thread.progress = 1;
    // An rng that always rolls 0.99: the 3% attempt fails.
    const unlucky = { generate: () => 0.99, generate_int: () => 0 } as unknown as rng_definition;
    rts2_craft_system.update(manager, unlucky, 0);
    equal(thread.skill_id, null);
    deepEqual(thread.bag, {});
    equal(worker.components.mana!.pot ?? 0, 0);
    equal(skill_mastery(worker, "fire_pot")!.attempts, 1);
});

test("a_reader_picks_up_a_recipe_and_gets_access", () => {
    const manager = empty_manager();
    const worker = pipe(spawn_bag_unit(manager, 0, 0, 50), with_rts2_aptitudes(aptitudes(1)), with_rts2_skills([]), with_rts2_mastery({}));
    spawn_rts2_recipe_scroll(manager, 5, 0, "glaze_vase", 0);
    create_rts2_recipe_scroll_system().update(manager, new rng_definition(1), 0);
    ok(worker.components.rts2_skills!.skills.includes("glaze_vase"));
    equal(manager.query(["rts2_recipe_scroll"]).length, 0);
});

test("a_recipe_too_hard_to_read_is_gone_and_teaches_nothing", () => {
    const manager = empty_manager();
    const worker = pipe(spawn_bag_unit(manager, 0, 0, 50), with_rts2_aptitudes(aptitudes(0)), with_rts2_skills([]), with_rts2_mastery({}));
    spawn_rts2_recipe_scroll(manager, 5, 0, "glaze_vase", 0);
    create_rts2_recipe_scroll_system().update(manager, new rng_definition(1), 0);
    equal(worker.components.rts2_skills!.skills.includes("glaze_vase"), false);
    equal(manager.query(["rts2_recipe_scroll"]).length, 0);
});

test("a_worker_leaves_a_recipe_she_already_knows", () => {
    const manager = empty_manager();
    pipe(spawn_bag_unit(manager, 0, 0, 50), with_rts2_aptitudes(aptitudes(1)), with_rts2_skills(["glaze_vase"]), with_rts2_mastery({}));
    spawn_rts2_recipe_scroll(manager, 5, 0, "glaze_vase", 0);
    create_rts2_recipe_scroll_system().update(manager, new rng_definition(1), 0);
    equal(manager.query(["rts2_recipe_scroll"]).length, 1);
});

test("recipes_appear_in_rooms_over_time_up_to_the_most", () => {
    const manager = empty_manager();
    pipe(manager.spawn(), (e) => {
        e.components.board_game_section = {
            kind: "chamber",
            section_id: "r1",
            section_type: "board_cell",
            chamber_role: "room",
            center: { x: 100, y: 100 },
            rects: [{ x: 0, y: 0, w: 200, h: 200 }],
            neighbor_section_ids: [],
        } as never;
        return e;
    });
    const system = create_rts2_recipe_scroll_system();
    const rng = new rng_definition(2);
    const every = rts2_hours_to_ticks(12);
    system.update(manager, rng, 0);
    equal(manager.query(["rts2_recipe_scroll"]).length, 0);
    for (let i = 1; i <= 20; i++) system.update(manager, rng, i * every);
    equal(manager.query(["rts2_recipe_scroll"]).length, 6);
});

test("every_recipe_fewer_than_three_founders_drew_goes_to_the_founders_who_fit_it_best", () => {
    const manager = empty_manager();
    const founder = (value: number, skills: readonly string[]) =>
        pipe(spawn_bag_unit(manager, 0, 0, 50), with_rts2_aptitudes(aptitudes(value)), with_rts2_skills([...skills] as never[]), with_rts2_mastery({}));
    // Everyone knows every recipe except the charm; the clumsy one cannot read it, the deft ones can.
    const all_but_charm = rts2_craft_skill_ids.filter((id) => id !== "carve_charm");
    const clumsy = founder(0.2, all_but_charm);
    const deft = founder(0.6, all_but_charm);
    const defter = founder(0.75, all_but_charm);
    const deftest = founder(0.9, all_but_charm);
    const handed = cover_missing_founder_skills(new rng_definition(1), [clumsy, deft, defter, deftest]);
    deepEqual(handed, ["carve_charm", "carve_charm", "carve_charm"]);
    equal(deftest.components.rts2_skills!.skills.includes("carve_charm"), true);
    equal(defter.components.rts2_skills!.skills.includes("carve_charm"), true);
    equal(deft.components.rts2_skills!.skills.includes("carve_charm"), true);
    equal(clumsy.components.rts2_skills!.skills.includes("carve_charm"), false);
    // Her mastery is rolled like any founder skill, and she keeps every recipe she had.
    const score = deftest.components.rts2_mastery!.skills.carve_charm!.score;
    ok(score >= founder_mastery_range.min && score <= founder_mastery_range.max);
    equal(deftest.components.rts2_skills!.skills.length, all_but_charm.length + 1);
    // Three founders know it now, so a second pass hands out nothing.
    deepEqual(cover_missing_founder_skills(new rng_definition(2), [clumsy, deft, defter, deftest]), []);
});
