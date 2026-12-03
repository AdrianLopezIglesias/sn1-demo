import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import type { entity_type } from "../../01_types/entity";
import { rng_definition } from "../../02_engine/rng";
import { distance_weight, inherit_distance_weight, roll_founder_distance_weight } from "../../03_helpers/rts2/rts2_banking";
import { distance_weight_range } from "../../07_data/identities/genetics";

function parent_with(weight: number): entity_type {
    return { id: 1, components: { banking: { value: 1, distance_weight: weight } } } as unknown as entity_type;
}

test("founder_distance_weight_is_inside_the_range", () => {
    const rng = new rng_definition(7);
    for (let i = 0; i < 50; i++) {
        const weight = roll_founder_distance_weight(rng);
        ok(weight >= distance_weight_range.min && weight <= distance_weight_range.max);
    }
});

test("child_keeps_parent_distance_weight_when_it_always_inherits", () => {
    equal(inherit_distance_weight(new rng_definition(3), parent_with(2.4), 1), 2.4);
});

test("child_distance_weight_mutates_and_stays_in_range_when_it_never_inherits", () => {
    const rng = new rng_definition(11);
    let moved = false;
    for (let i = 0; i < 50; i++) {
        const child = inherit_distance_weight(rng, parent_with(2), 0);
        ok(child >= distance_weight_range.min && child <= distance_weight_range.max);
        if (child !== 2) moved = true;
    }
    ok(moved);
});

test("a_worker_without_the_gene_weighs_distance_at_one", () => {
    equal(distance_weight({ id: 1, components: {} } as unknown as entity_type), 1);
});
