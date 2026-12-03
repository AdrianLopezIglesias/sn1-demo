import { test } from "node:test";
import { deepEqual, equal } from "node:assert/strict";
import { pipe } from "remeda";
import { with_rts2_lineage } from "../../04_builders/with_rts2_lineage";
import { with_hp } from "../../04_builders/with_hp";
import { rts2_family } from "../../03_helpers/rts2/rts2_family";
import { rts2_family_layout } from "../../03_helpers/rts2/rts2_dock_layout";
import { empty_manager } from "./support/rts2_test_world";

const founder = { born_tick: 0, parent_id: null, generation: 0, ancestor_ids: [] };

test("family_lists_both_parents_and_every_child_even_dead_ones", () => {
    const manager = empty_manager();
    const mother = pipe(manager.spawn(), with_hp(10), with_rts2_lineage(founder));
    const father = pipe(manager.spawn(), with_hp(10), with_rts2_lineage(founder));
    const child_line = { born_tick: 5, parent_id: mother.id, father_id: father.id, generation: 1, ancestor_ids: [mother.id] };
    const child = pipe(manager.spawn(), with_hp(10), with_rts2_lineage(child_line));
    mother.components.rts2_lineage!.child_ids = [child.id, 999];
    father.components.hp = { current: 0, max: 10 };

    deepEqual(rts2_family(manager, child).lineage, [
        { unit_id: mother.id, alive: true },
        { unit_id: father.id, alive: false },
    ]);
    deepEqual(rts2_family(manager, mother).offspring, [
        { unit_id: child.id, alive: true },
        { unit_id: 999, alive: false },
    ]);
    // The father never wrote the id down; the child naming him is enough.
    deepEqual(rts2_family(manager, father).offspring, [{ unit_id: child.id, alive: true }]);
    deepEqual(rts2_family(manager, mother).lineage, []);
});

test("family_layout_wraps_offspring_chips_and_pushes_the_rest_down", () => {
    const offspring = Array.from({ length: 20 }, (_, i) => ({ unit_id: i, alive: true }));
    const few = rts2_family_layout(0, 0, 400, { lineage: [], offspring: offspring.slice(0, 2) });
    const many = rts2_family_layout(0, 0, 400, { lineage: [], offspring });
    equal(many.offspring[0]!.rect.y < many.offspring[19]!.rect.y, true);
    equal(many.next_y > few.next_y, true);
});
