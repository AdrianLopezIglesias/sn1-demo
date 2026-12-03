import { test } from "node:test";
import { equal, deepEqual } from "node:assert/strict";
import type { rts2_skill_definition_type } from "../../01_types/rts2/rts2_skill";
import { craft_now, item_priorities, needs_plan, type item_counts_type, type needs_input_type } from "../../03_helpers/rts2/rts2_needs_plan";
import { get_rts2_skill } from "../../07_data/skills/skill_catalog";

const recipes = ["brew_coffee", "press_juice", "heat_water"].map((id) => get_rts2_skill(id)) as rts2_skill_definition_type[];

// Coffee is wanted and fades along the need curve: 7.19, 1.66, 1.15. Juice is wanted a bit: 3.5, between coffee 1 and coffee 2.
function input(held: item_counts_type): needs_input_type {
    return {
        needs: [
            { resource_id: "coffee_beverage", importance: 10, too_little: 3 },
            { resource_id: "juice", importance: 3.5, too_little: 1 },
        ],
        held,
        banking: 1,
        recipes,
    };
}

test("water_goes_to_coffee_then_juice_then_coffee_again", () => {
    const plan = needs_plan(input({ water: 3, heat: 3, fruit: 2, coffee: 3, mug: 3 }));
    const crafts = plan.crafts.map((craft) => craft.skill_id + "@" + craft.worth);
    // Coffee 1 wants a hot water, so she heats one. Juice (3.5) beats coffee 2 (1.66) for the next water.
    // A hot water is worth its share of a coffee: the coffee's ingredients are 70% of it, and hot water is 2.86 of its 4.86 goods.
    deepEqual(crafts, ["heat_water@2.96", "press_juice@3.5", "heat_water@0.68"]);
    equal(plan.claimed.water, 3);
});

test("she_heats_water_for_coffee_before_pressing_juice", () => {
    equal(craft_now(input({ water: 3, heat: 3, fruit: 2, coffee: 3, mug: 3 })), "heat_water");
});

test("she_brews_coffee_when_hot_water_is_in_hand", () => {
    equal(craft_now(input({ hot_water: 1, water: 1, fruit: 2, coffee: 1, mug: 1 })), "brew_coffee");
});

test("a_coffee_waiting_on_a_mug_holds_nothing_and_asks_for_the_mug", () => {
    const plan = needs_plan(input({ hot_water: 1, fruit: 2, coffee: 1 }));
    equal(plan.crafts.length, 0);
    equal(plan.claimed.hot_water ?? 0, 0);
    const mug = item_priorities(input({ hot_water: 1, fruit: 2, coffee: 1 })).find((item) => item.resource_id === "mug");
    // The mug is wanted at its share of the coffee: 7.19 × 0.7 × 1 / 4.86.
    equal(mug?.priority, 1.04);
});

test("water_left_by_stuck_coffees_goes_to_juice", () => {
    // Two coffees wait on mugs. They hold nothing, so the one water presses a juice.
    equal(craft_now(input({ hot_water: 2, water: 1, fruit: 2, coffee: 2 })), "press_juice");
});

test("juice_stops_once_the_wish_is_met", () => {
    equal(craft_now({ ...input({ water: 1, fruit: 2, juice: 1 }), needs: [{ resource_id: "juice", importance: 3.5, too_little: 1 }] }), null);
});

test("a_brewing_coffee_answers_a_wish", () => {
    const plan = needs_plan({ ...input({ hot_water: 3, coffee: 3, mug: 3 }), brewing: { coffee_beverage: 1 } });
    // Coffee 1 is brewing, so coffee 2 is the first one she starts.
    equal(plan.crafts[0]?.worth, 1.66);
});
