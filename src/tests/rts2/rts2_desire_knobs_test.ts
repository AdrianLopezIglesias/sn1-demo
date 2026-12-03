import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";
import type { desire_knob_type } from "../../01_types/rts2/desire_knob";
import { rng_definition } from "../../02_engine/rng";
import { desire_knob_hunger, desire_seeds_from_knob, roll_desire_knob, unit_knobs_for_identity } from "../../03_helpers/rts2/rts2_desire_knobs";
import { stamp_self_desire_rows, unit_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { craft_trade_multiplier, goods_inside, weekly_need_table, week_knobs } from "../../03_helpers/rts2/rts2_need_floor";
import { with_desire_knobs } from "../../04_builders/with_desire_knobs";
import { craft_ingredient_share, craft_reference_success, need_points_total } from "../../07_data/identities/need_floor";
import { desire_curve_exponent, rts2_identity_self_desire_knobs } from "../../07_data/identities/self_desire_knobs";
import { get_rts2_skill, rts2_craft_skill_ids } from "../../07_data/skills/skill_catalog";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_skill_definition_type } from "../../01_types/rts2/rts2_skill";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { empty_manager, spawn_bag_unit, test_rng } from "./support/rts2_test_world";

const sun_knob: desire_knob_type = { resource_id: "sun", importance: 20, too_little: 4, enough: 10 };

function near(actual: number, expected: number): void {
    equal(Math.abs(actual - expected) < 1e-9, true, `${actual} is not ${expected}`);
}

// The score curve: importance × (held / too_little) ^ desire_curve_exponent.
const sun_curve = (held: number) => 20 * (((held + 1) / 4) ** desire_curve_exponent - (held / 4) ** desire_curve_exponent);

test("up_to_too_little_the_score_grows_like_a_square_root", () => {
    // Too little 4: each unit is worth what it adds to the score.
    near(desire_knob_hunger(sun_knob, 0), 20 * (1 / 4) ** desire_curve_exponent);
    near(desire_knob_hunger(sun_knob, 1), sun_curve(1));
    // Each unit is worth less than the one before, and the second one less than half the first: a steep drop.
    for (let held = 1; held < 4; held++) {
        const ratio = desire_knob_hunger(sun_knob, held) / desire_knob_hunger(sun_knob, held - 1);
        equal(ratio < 1, true);
    }
    equal(desire_knob_hunger(sun_knob, 1) / desire_knob_hunger(sun_knob, 0) < 0.5, true);
    // The units up to too little add up to the whole importance.
    let score = 0;
    for (let held = 0; held < 4; held++) score += desire_knob_hunger(sun_knob, held);
    near(score, 20);
});

test("past_too_little_a_unit_is_a_quarter_of_the_curve_fading_to_zero_at_enough", () => {
    near(desire_knob_hunger(sun_knob, 4), sun_curve(4) * 0.25 * (6 / 6));
    near(desire_knob_hunger(sun_knob, 9), sun_curve(9) * 0.25 * (1 / 6));
    equal(desire_knob_hunger(sun_knob, 10), 0);
    equal(desire_knob_hunger(sun_knob, 15), 0);
});

test("seeds_are_one_row_per_unit_up_to_enough", () => {
    const seeds = desire_seeds_from_knob(sun_knob);
    equal(seeds.length, 10);
    deepEqual(seeds[0], { resource_ids: ["sun"], quantity: 1, priority: Math.round(sun_curve(0) * 100) / 100 });
});

test("a_missing_resource_beats_one_almost_full", () => {
    const sassy = { resource_id: "sassy", importance: 14, too_little: 2, enough: 2 } as const;
    const coffee_beverage = { resource_id: "coffee_beverage", importance: 16, too_little: 6, enough: 6 } as const;
    equal(desire_knob_hunger(sassy, 0) > desire_knob_hunger(coffee_beverage, 5), true);
});

test("a_knob_she_never_uses_is_never_hungry", () => {
    equal(desire_knob_hunger({ resource_id: "heat", importance: 12, too_little: 0, enough: 0 }, 0), 0);
    deepEqual(desire_seeds_from_knob({ resource_id: "heat", importance: 12, too_little: 0, enough: 0 }), []);
});

test("a_rolled_importance_stays_in_spread", () => {
    const rng = new rng_definition(7);
    for (let i = 0; i < 200; i++) {
        const knob = roll_desire_knob(rng, sun_knob, 0.5);
        equal(knob.importance >= 10 && knob.importance <= 30, true);
    }
});

function every_recipe(): Map<rts2_resource_id_type, rts2_skill_definition_type> {
    const recipes = new Map<rts2_resource_id_type, rts2_skill_definition_type>();
    for (const id of rts2_craft_skill_ids) {
        const skill = get_rts2_skill(id)!;
        if (!recipes.has(skill.recipe.output.resource_id)) recipes.set(skill.recipe.output.resource_id, skill);
    }
    return recipes;
}

test("a_crafted_good_is_worth_more_than_its_ingredients", () => {
    const recipes = every_recipe();
    equal(goods_inside("coffee", recipes), 1);
    // Hot water is water and heat; its ingredients are 70% of it.
    const step = craft_ingredient_share;
    near(goods_inside("hot_water", recipes), 2 / step);
    // A coffee is a bean, a mug and a hot water, and is worth more than all three.
    near(goods_inside("coffee_beverage", recipes), (1 + 1 + 2 / step) / step);
});

test("a_worker_spreads_her_points_over_her_week", () => {
    const ids = rts2_identity_self_desire_knobs.civilian.map((knob) => knob.resource_id);
    const skills = ["brew_coffee", "heat_water"];
    const knobs = week_knobs(ids, "civilian", "male", skills, 2);
    const week = weekly_need_table("civilian", skills, ids);
    // Too little is what her week uses, enough is that times her banking.
    const sun = knobs.find((knob) => knob.resource_id === "sun")!;
    equal(sun.too_little, week.get("sun"));
    equal(sun.enough, sun.too_little * 2);
    // The goods her own week uses share the points.
    const used = knobs.filter((knob) => (week.get(knob.resource_id) ?? 0) > 0);
    near(Math.round(used.reduce((sum, knob) => sum + knob.importance, 0)), need_points_total);
    // Brewing coffee, she needs beans and mugs, as many as her coffees.
    const mug = knobs.find((knob) => knob.resource_id === "mug")!;
    equal(mug.too_little, week.get("coffee_beverage"));
});

test("a_worker_who_cannot_brew_has_no_importance_for_a_mug", () => {
    const ids = rts2_identity_self_desire_knobs.civilian.map((knob) => knob.resource_id);
    const brewer = week_knobs(ids, "civilian", "male", ["brew_coffee", "heat_water"], 1).find((knob) => knob.resource_id === "mug")!;
    const other = week_knobs(ids, "civilian", "male", ["press_juice"], 1).find((knob) => knob.resource_id === "mug")!;
    ok(brewer.importance > 0);
    // Not in her week: no importance of her own. She trades it by what she has heard it is worth.
    deepEqual(other, { resource_id: "mug", importance: 0, too_little: 0, enough: 0 });
});

test("a_spawned_worker_knobs_follow_her_week_and_banking", () => {
    const manager = empty_manager();
    const unit = spawn_unit(manager, test_rng(), "P1", 0, 0, ["explorer"], "basic", undefined, undefined, "civilian", { sex: "male", banking: 2 });
    const sun = unit.components.desire_knobs!.knobs.find((knob) => knob.resource_id === "sun")!;
    const week = weekly_need_table("civilian", unit.components.rts2_skills?.skills ?? [], ["sun"]);
    equal(sun.too_little, week.get("sun"));
    equal(sun.enough, sun.too_little * 2);
});

test("two_spawned_civilians_get_knobs_for_every_good", () => {
    const manager = empty_manager();
    const rng = test_rng();
    spawn_unit(manager, rng, "P1", 0, 0, ["explorer"], "basic", undefined, undefined, "civilian");
    const [first] = manager.query(["desire_knobs"]);
    // One extra knob for her own seed (pollen or ovule).
    equal(first?.components.desire_knobs?.knobs.length, rts2_identity_self_desire_knobs.civilian.length + 1);
});

test("stamped_rows_follow_the_worker_own_knobs", () => {
    const manager = empty_manager();
    const hoarder_sun: desire_knob_type = { resource_id: "sun", importance: 30, too_little: 8, enough: 20 };
    const unit = with_desire_knobs([hoarder_sun])(spawn_bag_unit(manager, 0, 0, 40));
    stamp_self_desire_rows(unit, "civilian");
    const sun_rows = unit_desire_rows(unit).filter((row) => row.resource_ids[0] === "sun");
    deepEqual(sun_rows[0], { beneficiary_id: unit.id, resource_ids: ["sun"], quantity: 1, priority: Math.round(30 * (1 / 8) ** desire_curve_exponent * 100) / 100, source: "self" });
    equal(sun_rows[sun_rows.length - 1]?.quantity, 20);
    // A knob she lacks is worked out from her week.
    const coffee_knob = unit_knobs_for_identity(unit, "civilian").find((knob) => knob.resource_id === "coffee_beverage");
    ok(coffee_knob !== undefined && coffee_knob.importance > 0 && coffee_knob.too_little > 0);
});

test("in_trade_a_crafted_good_also_counts_its_failed_attempts", () => {
    // Raw goods trade at their need price.
    equal(craft_trade_multiplier("sun"), 1);
    // Hot water is one step: its ingredients over 0.7 × 0.5 instead of over 0.7, so twice its need price.
    near(craft_trade_multiplier("hot_water"), 1 / craft_reference_success);
    // A coffee is two steps deep (its hot water too), so it gains more than a single step does.
    const step = craft_ingredient_share * craft_reference_success;
    near(craft_trade_multiplier("coffee_beverage"), ((1 + 1 + 2 / step) / step) / ((1 + 1 + 2 / craft_ingredient_share) / craft_ingredient_share));
    equal(craft_trade_multiplier("coffee_beverage") > craft_trade_multiplier("hot_water"), true);
});
