import { test } from "node:test";
import { learn_room } from "../../03_helpers/rts2/rts2_sight";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import type { desire_importance_type } from "../../01_types/rts2/desire_knob";
import { rng_definition } from "../../02_engine/rng";
import { inherit_desire_knob, mix_desire_knobs, roll_founder_desire_knob } from "../../03_helpers/rts2/rts2_desire_knobs";
import { is_mating, run_mate_listen_round, run_mate_meetings } from "../../03_helpers/rts2/rts2_mate";
import { mate_adult_cycle, mate_mother_rest_cycles } from "../../07_data/identities/mate";
import { rts2_ticks_per_hour } from "../../03_helpers/rts2/rts2_clock";
import { with_rts2_dock } from "../../04_builders/with_rts2_dock";
import { founder_knob_ranges, genetics_inherit_chance, genetics_mutation_step } from "../../07_data/identities/genetics";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { empty_manager, test_rng } from "./support/rts2_test_world";

const parent_knob: desire_importance_type = { resource_id: "sun", importance: 777 };

test("founder_knobs_stay_inside_the_ranges", () => {
    const rng = new rng_definition(3);
    const r = founder_knob_ranges;
    for (let i = 0; i < 300; i++) {
        const knob = roll_founder_desire_knob(rng, "sun");
        equal(knob.importance >= r.importance.min && knob.importance <= r.importance.max, true);
    }
});

test("a_child_keeps_parent_values_at_the_inherit_chance", () => {
    const rng = new rng_definition(11);
    let kept = 0;
    const rolls = 3000;
    for (let i = 0; i < rolls; i++) {
        const child = inherit_desire_knob(rng, parent_knob);
        if (child.importance === parent_knob.importance) kept = kept + 1;
    }
    const share = kept / rolls;
    equal(Math.abs(share - genetics_inherit_chance) < 0.04, true, `kept share ${share}`);
});

test("a_mutated_value_takes_a_small_step_up_or_down", () => {
    const rng = new rng_definition(5);
    const r = founder_knob_ranges;
    const largest_step = (r.importance.max - r.importance.min) * genetics_mutation_step;
    let went_up = 0;
    let went_down = 0;
    for (let i = 0; i < 500; i++) {
        const child = inherit_desire_knob(rng, parent_knob, 0);
        const moved = child.importance - parent_knob.importance;
        equal(Math.abs(moved) <= largest_step + 0.01, true, `importance moved ${moved}`);
        if (moved > 0) went_up = went_up + 1;
        if (moved < 0) went_down = went_down + 1;
    }
    equal(went_up > 150 && went_down > 150, true, `up ${went_up} down ${went_down}`);
});

function adult_couple(manager: ReturnType<typeof empty_manager>, rng: ReturnType<typeof test_rng>, father_x: number = 40) {
    pipe(manager.spawn(), with_rts2_dock());
    const mother = spawn_unit(manager, rng, "P1", 0, 0, ["aggressive"], "civilian", undefined, undefined, "civilian", { sex: "female" });
    const father = spawn_unit(manager, rng, "P1", father_x, 0, ["aggressive"], "civilian", undefined, undefined, "civilian", { sex: "male" });
    mother.components.mana!.ovule = 1;
    father.components.mana!.pollen = 1;
    return { mother, father };
}

const adult_tick = () => rts2_ticks_per_hour() * mate_adult_cycle;

test("each_sex_makes_only_its_own_seed", () => {
    const manager = empty_manager();
    const { mother, father } = adult_couple(manager, test_rng());
    const mother_skills = mother.components.rts2_skills!.skills;
    const father_skills = father.components.rts2_skills!.skills;
    equal(mother_skills.includes("make_ovule"), true);
    equal(mother_skills.includes("make_pollen"), false);
    equal(father_skills.includes("make_pollen"), true);
    equal(father_skills.includes("make_ovule"), false);
    const mother_wants = mother.components.desire_knobs!.knobs.map((knob) => knob.resource_id);
    const father_wants = father.components.desire_knobs!.knobs.map((knob) => knob.resource_id);
    equal(mother_wants.includes("ovule") && !mother_wants.includes("pollen"), true);
    equal(father_wants.includes("pollen") && !father_wants.includes("ovule"), true);
});

test("a_couple_with_both_seeds_meets_and_has_a_child", () => {
    const manager = empty_manager();
    const rng = test_rng();
    const { mother, father } = adult_couple(manager, rng);
    const tick = adult_tick();
    run_mate_listen_round(manager, tick);
    equal(is_mating(mother), true);
    equal(is_mating(father), true);
    equal(mother.components.goal!.type, "meet");
    const before = manager.query(["rts2_lineage"]).length;
    run_mate_meetings(manager, rng, tick + 1);
    equal(manager.query(["rts2_lineage"]).length, before + 1);
    equal(is_mating(mother), false);
    equal(is_mating(father), false);
    equal(mother.components.mana!.ovule, 0);
    equal(father.components.mana!.pollen, 0);
    const child = manager.query(["rts2_lineage"]).find((u) => u.components.rts2_lineage!.parent_id === mother.id)!;
    equal(child.components.rts2_lineage!.father_id, father.id);
    equal(child.components.rts2_lineage!.generation, 1);
    equal(child.components.rts2_lineage!.ancestor_ids.join(","), String(mother.id));
    equal(child.components.rts2_sex !== undefined, true);
});

test("no_child_without_both_seeds", () => {
    const manager = empty_manager();
    const { mother, father } = adult_couple(manager, test_rng());
    father.components.mana!.pollen = 0;
    run_mate_listen_round(manager, adult_tick());
    equal(is_mating(mother), false);
    father.components.mana!.pollen = 1;
    mother.components.mana!.ovule = 0;
    run_mate_listen_round(manager, adult_tick());
    equal(is_mating(father), false);
});

test("no_mating_before_adulthood_or_while_the_mother_rests", () => {
    const manager = empty_manager();
    const rng = test_rng();
    const { mother, father } = adult_couple(manager, rng);
    run_mate_listen_round(manager, adult_tick() - 1);
    equal(is_mating(mother), false);
    run_mate_listen_round(manager, adult_tick());
    run_mate_meetings(manager, rng, adult_tick());
    mother.components.mana!.ovule = 1;
    father.components.mana!.pollen = 1;
    const hour = rts2_ticks_per_hour();
    run_mate_listen_round(manager, adult_tick() + hour * (mate_mother_rest_cycles - 1));
    equal(is_mating(mother), false);
    run_mate_listen_round(manager, adult_tick() + hour * mate_mother_rest_cycles);
    equal(is_mating(mother), true);
});

test("a_deal_is_cancelled_when_a_partner_loses_the_seed", () => {
    const manager = empty_manager();
    const rng = test_rng();
    const { mother, father } = adult_couple(manager, rng, 280);
    run_mate_listen_round(manager, adult_tick());
    equal(is_mating(mother), true);
    father.components.mana!.pollen = 0;
    const before = manager.query(["rts2_lineage"]).length;
    run_mate_meetings(manager, rng, adult_tick() + 1);
    equal(is_mating(mother), false);
    equal(is_mating(father), false);
    equal(manager.query(["rts2_lineage"]).length, before);
});

test("a_child_mixes_both_parents_knobs", () => {
    const rng = new rng_definition(9);
    const manager = empty_manager();
    const { mother, father } = adult_couple(manager, rng);
    const set_sun = (unit: typeof mother, importance: number) => {
        const knob = unit.components.desire_knobs!.knobs.find((k) => k.resource_id === "sun")!;
        knob.importance = importance;
    };
    set_sun(mother, 2);
    set_sun(father, 28);
    let from_mother = 0;
    let from_father = 0;
    for (let i = 0; i < 400; i++) {
        const sex = i % 2 === 0 ? "female" : "male";
        const knobs = mix_desire_knobs(rng, mother, father, "civilian", sex);
        const sun = knobs.find((k) => k.resource_id === "sun")!.importance;
        if (sun < 15) from_mother = from_mother + 1;
        else from_father = from_father + 1;
        const seed = sex === "female" ? "ovule" : "pollen";
        equal(knobs.some((k) => k.resource_id === seed), true);
    }
    equal(from_mother > 150 && from_father > 150, true, `mother ${from_mother} father ${from_father}`);
});

test("knob_weights_stay_inside_their_range_for_founders_and_children", () => {
    const rng = new rng_definition(7);
    const r = founder_knob_ranges;
    for (let i = 0; i < 300; i++) {
        const founder = roll_founder_desire_knob(rng, "sun");
        let knob = founder;
        for (let generation = 0; generation < 20; generation++) {
            knob = inherit_desire_knob(rng, knob);
        }
        for (const gene of [founder, knob]) {
            const tl = gene.too_little_weight!;
            const en = gene.enough_weight!;
            equal(tl >= r.too_little_weight.min && tl <= r.too_little_weight.max, true, `too_little_weight ${tl}`);
            equal(en >= r.enough_weight.min && en <= r.enough_weight.max, true, `enough_weight ${en}`);
        }
    }
});

test("she_only_hears_a_male_who_stands_in_a_room_she_has_explored", () => {
    const manager = empty_manager();
    const rng = test_rng();
    // Two rooms side by side: the mother stands in a, the father in b.
    for (const [section_id, x] of [["a", -500], ["b", 20]] as const) {
        pipe(manager.spawn(), (e) => {
            e.components.board_game_section = {
                kind: "chamber",
                section_id,
                section_type: "board_cell",
                chamber_role: "room",
                center: { x: x + 240, y: 0 },
                rects: [{ x, y: -500, w: 480, h: 1000 }],
                neighbor_section_ids: section_id === "a" ? ["b"] : ["a"],
            } as never;
            return e;
        });
    }
    const { mother, father } = adult_couple(manager, rng, 200);
    learn_room(mother, "a");
    learn_room(father, "a");
    learn_room(father, "b");
    const tick = adult_tick();
    // He stands in b, which she has never walked into: she does not hear him.
    run_mate_listen_round(manager, tick);
    equal(is_mating(mother), false);
    // Once she knows b, she hears him, and they agree to meet in a room both know.
    learn_room(mother, "b");
    run_mate_listen_round(manager, tick);
    equal(is_mating(mother), true);
});
