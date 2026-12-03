import { test } from "node:test";
import { deepEqual } from "node:assert/strict";
import { pipe } from "remeda";
import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { goal_score } from "../../01_types/goal_score";
import { with_team } from "../../04_builders/with_team";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_goal } from "../../04_builders/with_goal";
import { heard_claimed_ids, run_harvest_calls } from "../../03_helpers/rts2/rts2_harvest_call";
import { empty_manager, spawn_sun_source } from "./support/rts2_test_world";

function spawn_worker_heading_to(manager: entity_manager_definition, x: number, spawner: entity_type): entity_type {
    const worker = pipe(manager.spawn(), with_team("P1"), with_location(x, 0, 0), with_mana(20), with_goal());
    worker.components.goal = {
        type: "pickMana",
        assigner: "ai",
        status: "progress",
        score: goal_score(50),
        target_id: spawner.id,
        resource_id: "sun",
        cargo: [{ resource_id: "sun", amount: 3 }],
    };
    return worker;
}

// Lina and Mia both head to spawner A, and Noa heads to spawner B.
// Lina hears all three calls: B is taken for her, but A is not, since she is already on her way there.
test("her_own_spawner_never_counts_as_claimed_by_teammates_heading_there_too", () => {
    const manager = empty_manager();
    const spawner_a = spawn_sun_source(manager, 300, 0, 5);
    const spawner_b = spawn_sun_source(manager, -300, 0, 5);
    const lina = spawn_worker_heading_to(manager, 0, spawner_a);
    spawn_worker_heading_to(manager, 20, spawner_a);
    spawn_worker_heading_to(manager, 40, spawner_b);
    run_harvest_calls(manager, 30);
    deepEqual(heard_claimed_ids(lina, 30), [spawner_b.id]);
});

// A worker with no spawner of her own still hears every claim, so newcomers spread out.
test("a_worker_heading_nowhere_hears_every_claimed_spawner", () => {
    const manager = empty_manager();
    const spawner_a = spawn_sun_source(manager, 300, 0, 5);
    const spawner_b = spawn_sun_source(manager, -300, 0, 5);
    spawn_worker_heading_to(manager, 20, spawner_a);
    spawn_worker_heading_to(manager, 40, spawner_b);
    const newcomer = pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_mana(20), with_goal());
    run_harvest_calls(manager, 30);
    deepEqual(heard_claimed_ids(newcomer, 30).sort(), [spawner_a.id, spawner_b.id].sort());
});
