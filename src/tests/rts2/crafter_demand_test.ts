import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { start_crafter_thread } from "../../03_helpers/rts2/rts2_crafter";
import { desire_rows_from_seeds, replace_desire_source } from "../../03_helpers/rts2/rts2_desire";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_crafter } from "../../04_builders/with_rts2_crafter";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { spawn_transformer } from "../../08_spwaners/spawn_rts2_crafter";
import { basic_inventory_base_output_desire_seeds } from "../../07_data/director/basic_inventory_desire_seeds";
import { empty_manager } from "./support/rts2_test_world";

test("transformer_crafts_without_a_controller", () => {
    const manager = empty_manager();
    const transformer = spawn_transformer(manager, 0, 0);
    const bag = transformer.components.mana;
    if (bag) {
        bag.water = 1;
    }
    const started = start_crafter_thread(transformer);
    const skill_id = get_property(transformer, "components.rts2_crafter.threads.0.skill_id");
    equal(started, true);
    equal(is(skill_id, "equal_to", "heat_water"), true);
});

test("base_does_not_craft_sassy_without_demand", () => {
    const manager = empty_manager();
    const base = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(20),
        with_rts2_skills(["sun_sassification"]),
        with_rts2_crafter({
            slot_cap: 20,
            thread_count: 1,
            auto_skill_id: "sun_sassification",
            provides: [],
        }),
    );
    const bag = base.components.mana;
    if (bag) {
        bag.sun = 3;
        bag.breeze = 3;
        bag.fun = 3;
    }
    const started = start_crafter_thread(base);
    equal(started, false);
});

test("base_crafts_sassy_when_director_wants_it", () => {
    const manager = empty_manager();
    const base = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(20),
        with_rts2_skills(["sun_sassification"]),
        with_rts2_crafter({
            slot_cap: 20,
            thread_count: 1,
            auto_skill_id: "sun_sassification",
            provides: [],
        }),
    );
    const bag = base.components.mana;
    if (bag) {
        bag.sun = 3;
        bag.breeze = 3;
        bag.fun = 3;
    }
    replace_desire_source(base, "director", desire_rows_from_seeds(base.id, "director", basic_inventory_base_output_desire_seeds));
    const started = start_crafter_thread(base);
    const skill_id = get_property(base, "components.rts2_crafter.threads.0.skill_id");
    equal(started, true);
    equal(is(skill_id, "equal_to", "sun_sassification"), true);
});

test("base_does_not_craft_sassy_when_stock_covers_director_want", () => {
    const manager = empty_manager();
    const base = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(20),
        with_rts2_skills(["sun_sassification"]),
        with_rts2_crafter({
            slot_cap: 20,
            thread_count: 1,
            auto_skill_id: "sun_sassification",
            provides: [],
        }),
    );
    const bag = base.components.mana;
    if (bag) {
        bag.sun = 3;
        bag.breeze = 3;
        bag.fun = 3;
        bag.sassy = 2;
    }
    replace_desire_source(base, "director", desire_rows_from_seeds(base.id, "director", basic_inventory_base_output_desire_seeds));
    const started = start_crafter_thread(base);
    equal(started, false);
});
