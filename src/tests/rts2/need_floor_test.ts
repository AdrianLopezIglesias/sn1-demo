import { test } from "node:test";
import { equal } from "node:assert/strict";
import { need_knob, need_knobs, need_table } from "../../03_helpers/rts2/rts2_need_floor";
import { knob_table_for } from "../../03_helpers/rts2/rts2_desire_knobs";
import { upkeep_live_multiplier } from "../../03_helpers/rts2/rts2_tempo";

// How many times a need of this base period comes due in one day.
const per_day = (base_hours: number) => Math.ceil(24 / (base_hours * upkeep_live_multiplier()));

const carried = (sex: "male" | "female") => knob_table_for("civilian", sex).map((knob) => knob.resource_id);

test("too_little_is_one_day_of_upkeeps", () => {
    const table = need_table("civilian", "male", carried("male"));
    // A day of hourly sun, plus 3 for each sassy she makes (one every 12 hours).
    equal(table.get("sun"), per_day(1) + 3 * per_day(12));
    equal(table.get("coffee_beverage"), per_day(6));
});

test("recipes_add_their_ingredients_down_the_tree", () => {
    const table = need_table("civilian", "male", carried("male"));
    // 2 cakes to eat (one every 12 hours), 3 for the remedy, 1 for the pollen, 2 for the daily banquet, 1 for the picnic: 9 cakes, 9 dough, 18 flour.
    equal(table.get("cake"), 9);
    equal(table.get("dough"), 9);
    equal(table.get("flour"), 18);
    // Each cake takes a cocoa.
    equal(table.get("cocoa"), 9);
    // A day of fruit to eat, plus 2 for each juice: a day of juice to drink, 9 for the cakes, 2 for the daily banquet.
    const juices = per_day(8) + 9 + 2;
    equal(table.get("juice"), juices);
    equal(table.get("fruit"), per_day(4) + 2 * juices);
    // The daily bed: 3 planks of 2 woods each.
    equal(table.get("plank"), 3);
    equal(table.get("wood"), 6);
});

test("each_sex_counts_only_its_own_seed", () => {
    const male = need_table("civilian", "male", carried("male"));
    const female = need_table("civilian", "female", carried("female"));
    equal(male.get("pollen"), 1);
    equal(male.get("ovule"), undefined);
    equal(female.get("ovule"), 1);
    equal(female.get("pollen"), undefined);
});

test("she_heats_her_own_water_so_heat_is_a_need", () => {
    const table = need_table("civilian", "female", carried("female"));
    const hot_water = table.get("hot_water") ?? 0;
    equal(hot_water > 0, true);
    // One heat per hot water, one per pot and two per glass.
    const pots = table.get("pot") ?? 0;
    const glasses = table.get("glass") ?? 0;
    equal(table.get("heat"), hot_water + pots + glasses * 2);
});

test("enough_is_too_little_times_banking_rounded_up", () => {
    const knob = need_knob({ resource_id: "water", importance: 8 }, 5, 2.3);
    equal(knob.too_little, 5);
    equal(knob.enough, 12);
    equal(need_knob({ resource_id: "water", importance: 8 }, 5, 1).enough, 5);
});

test("a_resource_she_never_uses_has_zero_knobs", () => {
    const knobs = need_knobs([{ resource_id: "shade", importance: 12 }], "civilian", "male", 3);
    equal(knobs[0]!.too_little, 0);
    equal(knobs[0]!.enough, 0);
});

test("weights_bend_too_little_and_enough", () => {
    const knob = need_knob({ resource_id: "water", importance: 8, too_little_weight: 0.5, enough_weight: 3 }, 5, 2);
    equal(knob.too_little, 3);
    equal(knob.enough, 18);
});

test("enough_never_drops_below_too_little", () => {
    const knob = need_knob({ resource_id: "water", importance: 8, too_little_weight: 4, enough_weight: 0.5 }, 5, 1);
    equal(knob.too_little, 20);
    equal(knob.enough, 20);
});

test("each_weekly_good_is_one_a_window", () => {
    const table = need_table("civilian", "female", carried("female"));
    for (const good of ["quilt", "lantern", "vase", "banquet", "charm", "bed"] as const) {
        equal(table.get(good), 1, good);
    }
    // The far parts: one of each per week.
    for (const part of ["silk", "amber", "pearl", "crystal"] as const) {
        equal(table.get(part), 1, part);
    }
});
