import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { with_hp } from "../../04_builders/with_hp";
import { use_unit_skill_command } from "../../05_commands/use_unit_skill_command";
import { get_rts2_skill, rts2_craft_skill_ids } from "../../07_data/skills/skill_catalog";
import { rts2_generators } from "../../07_data/policy/generators";
import { take_remedy_if_hurt } from "../../09_systems/rts2_consume_system";
import { empty_manager, spawn_bag_unit, test_rng } from "./support/rts2_test_world";

test("the_six_basics_come_from_deposits", () => {
    for (const id of ["fruit", "flour", "herb", "salt", "egg", "honey"] as const) {
        equal((rts2_generators[id] ?? []).length > 0, true, id);
    }
});

test("each_tier_uses_the_tier_below", () => {
    equal(get_rts2_skill("press_juice")?.recipe.inputs.fruit, 2);
    equal(get_rts2_skill("knead_dough")?.recipe.inputs.salt, 1);
    equal(get_rts2_skill("bake_cake")?.recipe.inputs.dough, 1);
    equal(get_rts2_skill("bake_cake")?.recipe.inputs.egg, 1);
    equal(get_rts2_skill("brew_remedy")?.recipe.inputs.cake, 3);
    equal(get_rts2_skill("brew_remedy")?.recipe.inputs.honey, 3);
});

test("worker_bakes_a_cake_from_the_whole_chain", () => {
    const manager = empty_manager();
    const worker = pipe(spawn_bag_unit(manager, 0, 0, 30), with_rts2_skills([...rts2_craft_skill_ids]));
    const bag = worker.components.mana!;
    bag.fruit = 2;
    bag.water = 2;
    bag.flour = 2;
    bag.salt = 1;
    bag.egg = 1;
    bag.cocoa = 1;
    for (const skill_id of ["press_juice", "knead_dough", "bake_cake"]) {
        use_unit_skill_command.execute(manager, test_rng(), 0, { unit_id: worker.id, skill_id });
    }
    equal(get_property(worker, "components.mana.cake"), 1);
    equal(get_property(worker, "components.mana.juice"), 0);
    equal(get_property(worker, "components.mana.dough"), 0);
});

test("hurt_worker_takes_a_remedy_and_heals_ten", () => {
    const manager = empty_manager();
    const worker = pipe(spawn_bag_unit(manager, 0, 0, 10), with_hp(80));
    worker.components.hp!.current = 50;
    worker.components.mana!.remedy = 2;
    equal(take_remedy_if_hurt(worker), true);
    equal(worker.components.hp!.current, 60);
    equal(worker.components.mana!.remedy, 1);
});

test("barely_hurt_worker_keeps_the_remedy", () => {
    const manager = empty_manager();
    const worker = pipe(spawn_bag_unit(manager, 0, 0, 10), with_hp(80));
    worker.components.hp!.current = 75;
    worker.components.mana!.remedy = 1;
    equal(take_remedy_if_hurt(worker), false);
    equal(worker.components.hp!.current, 75);
    equal(worker.components.mana!.remedy, 1);
});
