import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { pipe } from "remeda";
import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { desire_knob_type } from "../../01_types/rts2/desire_knob";
import type { rts2_skill_id_type } from "../../01_types/rts2/rts2_skill";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_desire_knobs } from "../../04_builders/with_desire_knobs";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_rts2_crafter } from "../../04_builders/with_rts2_crafter";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { with_rts2_mastery } from "../../04_builders/with_rts2_mastery";
import { with_hp } from "../../04_builders/with_hp";
import { desire_knob_hunger } from "../../03_helpers/rts2/rts2_desire_knobs";
import { craft_success_chance } from "../../03_helpers/rts2/rts2_mastery";
import { toggle_filter_item } from "../../09_systems/rts2_dock_input_system";
import { rts2_page_of, rts2_unit_table_layout } from "../../03_helpers/rts2/rts2_dock_layout";
import { by_rts2_display_order, rts2_craft_tier, rts2_craft_tiers, rts2_item_tree, rts2_resource_ids_display_order } from "../../07_data/skills/skill_catalog";
import {
    world_resource_rows,
    craft_ability,
    world_listed_goods,
    world_listed_skill_ids,
    list_filter_label,
    list_filter_of,
    no_list_filter,
    world_picked_id,
    world_skill_rows,
    world_worker_resource_rows,
    world_worker_skill_rows,
} from "../../03_helpers/rts2/rts2_world_board";
import { empty_manager, spawn_bag_unit, spawn_sun_source } from "./support/rts2_test_world";

const fruit_knob: desire_knob_type = { resource_id: "fruit", importance: 18, too_little: 41, enough: 163 };
const juice_knob: desire_knob_type = { resource_id: "juice", importance: 16, too_little: 11, enough: 52 };

function spawn_worker(manager: entity_manager_definition, bag: Record<string, number>, skills: rts2_skill_id_type[] = [], level = 0): entity_type {
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 800),
        with_rts2_duty("civilian", [], null),
        with_desire_knobs([fruit_knob, juice_knob]),
    );
    Object.assign(worker.components.mana!, bag);
    if (skills.length > 0) {
        const mastery = Object.fromEntries(skills.map((id) => [id, { score: level, attempts: 10, successes: 4 }]));
        pipe(
            worker,
            with_rts2_skills(skills),
            with_rts2_mastery(mastery),
            with_rts2_crafter({ slot_cap: 800, thread_count: 1, auto_skill_id: skills[0]!, provides: [] }),
        );
    }
    return worker;
}

function row_for<T extends { resource_id: string }>(rows: T[], resource_id: string): T {
    return rows.find((row) => row.resource_id === resource_id)!;
}

test("every_unit_of_a_good_is_counted_once_by_where_it_sits", () => {
    const manager = empty_manager();
    spawn_worker(manager, { sun: 5 });
    const brewer = spawn_worker(manager, { sun: 2 }, ["sun_sassification"]);
    brewer.components.rts2_crafter!.threads[0] = { skill_id: "sun_sassification", progress: 0.5, bag: { sun: 3 } };
    const base = pipe(spawn_bag_unit(manager, 0, 0, 80), with_controllable("P1", 100));
    base.components.mana!.sun = 7;
    spawn_sun_source(manager, 0, 0, 4);
    const sun = row_for(world_resource_rows(manager), "sun");
    deepEqual(sun, { resource_id: "sun", total: 21, workers: 7, bases: 7, stations: 0, spawners: 4, spawner_count: 1, spawner_known: 1, brewing: 3, crafters: 0 });
});

test("a_dead_worker_s_bag_is_not_counted", () => {
    const manager = empty_manager();
    const dead = pipe(spawn_worker(manager, { sun: 5 }), with_hp(10));
    dead.components.hp!.current = 0;
    equal(row_for(world_resource_rows(manager), "sun").total, 0);
});

test("workers_are_listed_by_what_their_next_unit_is_worth", () => {
    const manager = empty_manager();
    const rich = spawn_worker(manager, { fruit: 60 });
    const poor = spawn_worker(manager, { fruit: 3 });
    const rows = world_worker_resource_rows(manager, "fruit");
    deepEqual(
        rows.map((row) => row.unit_id),
        [poor.id, rich.id],
    );
    deepEqual(rows[0], { unit_id: poor.id, held: 3, too_little: 41, enough: 163, next_worth: desire_knob_hunger(fruit_knob, 3) });
});

test("each_recipe_counts_who_knows_it_and_every_attempt", () => {
    const manager = empty_manager();
    spawn_worker(manager, {}, ["press_juice"], 13);
    spawn_worker(manager, {}, ["press_juice", "sun_sassification"], 5);
    const juice = world_skill_rows(manager).find((row) => row.skill_id === "press_juice")!;
    deepEqual(juice, { skill_id: "press_juice", know: 2, brewing: 0, attempts: 20, successes: 8 });
});

test("the_plan_column_says_why_a_worker_is_not_pressing_juice", () => {
    const manager = empty_manager();
    // 80 fruit is plenty to risk 2. The careful one has only 8 mastery points (27% success): her last 2 fruit are not worth that gamble.
    const ready = spawn_worker(manager, { fruit: 80, water: 10 }, ["press_juice"], 18);
    const careful = spawn_worker(manager, { fruit: 2, water: 10 }, ["press_juice"], 8);
    const dry = spawn_worker(manager, { fruit: 20 }, ["press_juice"], 17);
    const full = spawn_worker(manager, { fruit: 20, water: 10, juice: 60 }, ["press_juice"], 16);
    const busy = spawn_worker(manager, { fruit: 20, water: 10 }, ["press_juice", "sun_sassification"], 15);
    busy.components.rts2_crafter!.threads[0] = { skill_id: "sun_sassification", progress: 0.2, bag: { sun: 3 } };
    const rows = world_worker_skill_rows(manager, "press_juice");
    const by_id = new Map(rows.map((row) => [row.unit_id, row]));
    equal(by_id.get(ready.id)!.verdict, "would start");
    equal(by_id.get(careful.id)!.verdict, "held back");
    equal(by_id.get(dry.id)!.verdict, "missing");
    deepEqual(by_id.get(dry.id)!.missing, ["water"]);
    equal(by_id.get(full.id)!.verdict, "not wanted");
    equal(by_id.get(busy.id)!.verdict, "busy");
    equal(by_id.get(busy.id)!.busy_with, "sun_sassification");
    equal(rows[0]!.unit_id, ready.id);
});

test("the_world_tab_lists_every_good_even_at_0_and_keeps_the_picked_one", () => {
    const manager = empty_manager();
    spawn_worker(manager, { sun: 5 });
    // Only sun exists, yet every good is listed, in the display order.
    const listed = world_listed_goods(manager, null, no_list_filter).map((row) => row.resource_id);
    deepEqual(listed, world_resource_rows(manager).map((row) => row.resource_id));
    equal(listed.includes("remedy"), true);
    equal(listed.indexOf("remedy") < listed.indexOf("sun"), true);
    equal(world_picked_id(["sun", "fruit"], "fruit"), "fruit");
    equal(world_picked_id(["sun", "fruit"], "remedy"), "sun");
    equal(world_picked_id([], "remedy"), null);
});

test("a_good_s_tier_counts_its_crafting_steps_above_basic_goods", () => {
    equal(rts2_craft_tier("sun"), 1);
    equal(rts2_craft_tier("juice"), 2);
    equal(rts2_craft_tier("cake"), 3);
    equal(rts2_craft_tier("remedy"), 4);
    deepEqual(rts2_craft_tiers, [1, 2, 3, 4]);
});

test("an_item_s_tree_is_the_item_and_everything_needed_to_make_it", () => {
    const remedy = rts2_item_tree("remedy");
    for (const id of ["remedy", "cake", "dough", "juice", "hot_water", "fruit", "water", "flour", "herb", "honey"]) {
        equal(remedy.has(id), true, id);
    }
    equal(remedy.has("sassy"), false);
    deepEqual([...rts2_item_tree("sun")], ["sun"]);
});

test("a_tier_shows_only_that_tier_and_an_item_shows_its_parts", () => {
    const manager = empty_manager();
    spawn_worker(manager, { sun: 5, fruit: 3, juice: 2, cake: 1 });
    const goods = (filter: { tier: number | null; item: string | null }) => world_listed_goods(manager, null, filter).map((row) => row.resource_id);
    // With no filter, every good, held or not; higher tiers first, then the catalog's sort value: sun (10) before fruit (120).
    const all = goods(no_list_filter);
    equal(all.length, world_resource_rows(manager).length);
    equal(all.indexOf("cake") < all.indexOf("juice") && all.indexOf("juice") < all.indexOf("sun") && all.indexOf("sun") < all.indexOf("fruit"), true);
    // A tier: only its own goods, even ones nobody holds; no parts from below.
    const t4 = goods({ tier: 4, item: null });
    deepEqual([...t4].sort(), ["banquet", "picnic", "pollen", "remedy"]);
    equal(goods({ tier: 1, item: null }).includes("juice"), false);
    // An item: it and its whole tree, even goods nobody holds.
    const juice = goods({ tier: null, item: "juice" });
    deepEqual([...juice].sort(), ["fruit", "juice", "water"]);
    equal(goods({ tier: null, item: "remedy" }).length, rts2_item_tree("remedy").size);
    // The item wins over the tier while it is set; an older save's list of tiers counts as no filter.
    deepEqual(list_filter_of({ tier_filter: 4, filter_item_id: "juice" }), { tier: null, item: "juice" });
    deepEqual(list_filter_of({ tier_filter: [1, 2] }), no_list_filter);
    // Recipes follow what they make.
    equal(world_listed_skill_ids({ tier: 4, item: null }).includes("brew_remedy"), true);
    equal(world_listed_skill_ids({ tier: 4, item: null }).includes("press_juice"), false);
    equal(world_listed_skill_ids({ tier: null, item: "remedy" }).includes("press_juice"), true);
    deepEqual(list_filter_label({ tier: null, item: "banquet" }), "Banquet + parts");
    deepEqual(list_filter_label({ tier: 4, item: null }), "T4");
});

test("lists_put_higher_tiers_first_then_the_sort_value", () => {
    deepEqual(["sun", "juice", "remedy", "fruit", "cake"].sort(by_rts2_display_order), ["remedy", "cake", "juice", "sun", "fruit"]);
    equal(rts2_craft_tier(rts2_resource_ids_display_order[rts2_resource_ids_display_order.length - 1]!), 1);
    equal(rts2_craft_tier(rts2_resource_ids_display_order[0]!), 4);
});

test("crafters_counts_the_workers_who_know_a_recipe_for_a_good", () => {
    const manager = empty_manager();
    spawn_worker(manager, {}, ["press_juice"], 13);
    spawn_worker(manager, {}, ["press_juice", "sun_sassification"], 5);
    spawn_worker(manager, {});
    const rows = world_resource_rows(manager);
    equal(row_for(rows, "juice").crafters, 2);
    equal(row_for(rows, "sassy").crafters, 1);
    equal(row_for(rows, "fruit").crafters, 0);
});

test("her_crafting_ability_for_a_good_is_her_best_recipe_with_level_and_chance", () => {
    const manager = empty_manager();
    const presser = spawn_worker(manager, {}, ["press_juice"], 13);
    const ability = craft_ability(presser, "juice");
    equal(ability.kind, "known");
    if (ability.kind === "known") {
        equal(ability.skill_id, "press_juice");
        equal(ability.level, 13);
        equal(ability.chance, craft_success_chance(presser, "press_juice"));
    }
    equal(craft_ability(presser, "sassy").kind, "unknown");
    equal(craft_ability(presser, "fruit").kind, "basic");
});

test("clicking_the_filtered_item_again_shows_every_good", () => {
    const dock: { tier_filter?: number | null; filter_item_id?: string | null; resource_page?: number } = { tier_filter: 4, resource_page: 2 };
    toggle_filter_item(dock, "banquet");
    // A new filter starts its list on the first page.
    deepEqual(dock, { tier_filter: 4, filter_item_id: "banquet", resource_page: 0 });
    toggle_filter_item(dock, "cake");
    equal(dock.filter_item_id, "cake");
    toggle_filter_item(dock, "cake");
    deepEqual(dock, { tier_filter: null, filter_item_id: null, resource_page: 0 });
});

test("a_long_list_shows_one_page_at_a_time_and_stays_inside_its_pages", () => {
    deepEqual(rts2_page_of(45, 20, undefined), { page: 0, pages: 3, start: 0, size: 20 });
    deepEqual(rts2_page_of(45, 20, 2), { page: 2, pages: 3, start: 40, size: 20 });
    // A page past the end (the list got shorter) shows the last page; a list that fits has one page.
    equal(rts2_page_of(45, 20, 9).page, 2);
    equal(rts2_page_of(12, 20, 3).page, 0);
    equal(rts2_page_of(0, 20, 0).pages, 1);
});

test("the_workers_list_turns_its_last_row_into_a_pager_when_workers_do_not_fit", () => {
    const dock = { x: 1500, y: 0, w: 380, h: 500 };
    const worker_rows = (count: number) => Array.from({ length: count }, (_, index) => ({ unit_id: 100 + index, skill_ids: [] }) as never);
    const fits = rts2_unit_table_layout(dock, worker_rows(5), null, 0);
    equal(fits.pager, null);
    equal(fits.rows.length, 5);
    const many = rts2_unit_table_layout(dock, worker_rows(40), null, 0);
    const per_page = many.pager!.size;
    equal(many.rows.length, per_page);
    equal(many.pager!.pages, Math.ceil(40 / per_page));
    const second = rts2_unit_table_layout(dock, worker_rows(40), null, 1);
    equal(second.rows[0]!.unit_id, 100 + per_page);
});

test("a_spawner_counts_as_found_only_while_a_living_worker_knows_its_room", async () => {
    const { with_rts2_sight } = await import("../../04_builders/with_rts2_sight");
    const { learn_room } = await import("../../03_helpers/rts2/rts2_sight");
    const manager = empty_manager();
    // Two rooms side by side: a [0, 1000], b [1100, 2100], each with one sun spawner.
    for (const [section_id, x] of [["a", 0], ["b", 1100]] as const) {
        pipe(manager.spawn(), (e) => {
            e.components.board_game_section = {
                kind: "chamber",
                section_id,
                section_type: "board_cell",
                chamber_role: "room",
                center: { x: x + 500, y: 0 },
                rects: [{ x, y: -500, w: 1000, h: 1000 }],
                neighbor_section_ids: section_id === "a" ? ["b"] : ["a"],
            } as never;
            return e;
        });
        spawn_sun_source(manager, x + 500, 0, 0);
    }
    const stay = pipe(spawn_worker(manager, {}), with_rts2_sight());
    const finder = pipe(spawn_worker(manager, {}), with_hp(10), with_rts2_sight());
    learn_room(stay, "a");
    learn_room(finder, "a");
    learn_room(finder, "b");
    const sun = () => world_resource_rows(manager).find((row) => row.resource_id === "sun")!;
    equal(sun().spawner_count, 2);
    equal(sun().spawner_known, 2);
    // The only one who knew room b dies: its spawner is unknown again.
    finder.components.hp!.current = 0;
    equal(sun().spawner_known, 1);
});
