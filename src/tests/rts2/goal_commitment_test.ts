import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { goal_component_type } from "../../01_types/components/goal_component";
import type { desire_knob_type } from "../../01_types/rts2/desire_knob";
import { goal_score } from "../../01_types/goal_score";
import { with_team } from "../../04_builders/with_team";
import { with_hp } from "../../04_builders/with_hp";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_goal } from "../../04_builders/with_goal";
import { with_brain } from "../../04_builders/with_brain";
import { with_desire_knobs } from "../../04_builders/with_desire_knobs";
import { with_share_state } from "../../04_builders/with_share_state";
import { with_share_generosity } from "../../04_builders/with_share_generosity";
import { with_rts2_stats } from "../../04_builders/with_rts2_stats";
import { goal_system_definition } from "../../09_systems/goal_system";
import { evaluator_registry } from "../../09_systems/evaluators/evaluator_registry";
import { is_sharing, run_share_listen_round } from "../../03_helpers/rts2/rts2_share";
import { goal_commitment_bump } from "../../07_data/identities/goal_commitment";
import { share_trust_range } from "../../07_data/identities/share";
import { empty_manager, test_rng } from "./support/rts2_test_world";

// A pretend brain with two options whose scores each test sets by hand.
const offers: { first: { goal: goal_component_type; score: number }; second: { goal: goal_component_type; score: number } } = {
    first: { goal: hold_at(0), score: 0 },
    second: { goal: hold_at(500), score: 0 },
};
evaluator_registry["commitment_test"] = [
    () => ({ score: goal_score(offers.first.score), goal: { ...offers.first.goal } }),
    () => ({ score: goal_score(offers.second.score), goal: { ...offers.second.goal } }),
];

function hold_at(x: number): goal_component_type {
    return { type: "hold", assigner: "ai", status: "progress", score: goal_score(0), x, y: 0 };
}

function pick_sun(target_id: number, amount: number): goal_component_type {
    return {
        type: "pickMana",
        assigner: "ai",
        status: "progress",
        score: goal_score(0),
        target_id,
        resource_id: "sun",
        cargo: [{ resource_id: "sun", amount }],
    };
}

function spawn_thinker(manager: entity_manager_definition): entity_type {
    return pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_goal(), with_brain("commitment_test"));
}

function goal_x(entity: entity_type): number | undefined {
    const goal = entity.components.goal;
    return goal?.type === "hold" ? goal.x : undefined;
}

test("a_chosen_goal_holds_against_a_rival_that_is_only_a_bit_better", () => {
    const manager = empty_manager();
    const worker = spawn_thinker(manager);
    const system = new goal_system_definition();
    offers.first = { goal: hold_at(0), score: 100 };
    offers.second = { goal: hold_at(500), score: 90 };
    system.update(manager, test_rng(), 6);
    equal(goal_x(worker), 0);
    equal(worker.components.goal?.commitment, goal_commitment_bump);
    // The rival is now half again as good, but her own goal still counts about 2.45 times over.
    offers.second.score = 150;
    system.update(manager, test_rng(), 12);
    equal(goal_x(worker), 0);
});

test("a_rival_far_more_important_pulls_her_away", () => {
    const manager = empty_manager();
    const worker = spawn_thinker(manager);
    const system = new goal_system_definition();
    offers.first = { goal: hold_at(0), score: 100 };
    offers.second = { goal: hold_at(500), score: 90 };
    system.update(manager, test_rng(), 6);
    offers.second.score = 400;
    system.update(manager, test_rng(), 12);
    equal(goal_x(worker), 500);
    equal(worker.components.goal?.commitment, goal_commitment_bump);
});

test("commitment_fades_round_after_round_but_never_below_one", () => {
    const manager = empty_manager();
    const worker = spawn_thinker(manager);
    const system = new goal_system_definition();
    offers.first = { goal: hold_at(0), score: 100 };
    offers.second = { goal: hold_at(500), score: 0 };
    let previous = goal_commitment_bump + 1;
    for (let round = 0; round < 800; round++) {
        system.update(manager, test_rng(), round * 6);
        const commitment = worker.components.goal!.commitment!;
        equal(commitment < previous || commitment === 1, true);
        equal(commitment >= 1, true);
        previous = commitment;
    }
    equal(previous < 1.01, true);
});

test("a_pick_that_shrinks_as_her_bag_fills_is_still_the_trip_she_committed_to", () => {
    const manager = empty_manager();
    const worker = spawn_thinker(manager);
    const system = new goal_system_definition();
    offers.first = { goal: pick_sun(7, 3), score: 100 };
    offers.second = { goal: pick_sun(8, 3), score: 90 };
    system.update(manager, test_rng(), 6);
    equal(worker.components.goal?.type === "pickMana" && worker.components.goal.target_id, 7);
    // She picked one sun: the same spawner now asks for 2, and the other spawner looks a bit better.
    offers.first = { goal: pick_sun(7, 2), score: 100 };
    offers.second.score = 150;
    system.update(manager, test_rng(), 12);
    equal(worker.components.goal?.type === "pickMana" && worker.components.goal.target_id, 7);
});

// ---------- sharing on the same scoreboard ----------

const sun_knob: desire_knob_type = { resource_id: "sun", importance: 20, too_little: 2, enough: 6 };

// One wide room around the origin: sharers hear each other only when they stand in the same room.
function manager_with_hall(): entity_manager_definition {
    const manager = empty_manager();
    pipe(manager.spawn(), (e) => {
        e.components.board_game_section = {
            kind: "chamber",
            section_id: "hall",
            section_type: "board_cell",
            chamber_role: "room",
            center: { x: 4900, y: 0 },
            rects: [{ x: -100, y: -500, w: 10000, h: 1000 }],
            neighbor_section_ids: [],
        } as never;
        return e;
    });
    return manager;
}

function spawn_sharer(manager: entity_manager_definition, x: number, sun: number): entity_type {
    const worker = pipe(
        manager.spawn(),
        with_team("P1"),
        with_hp(10),
        with_location(x, 0, 0),
        with_mana(20),
        with_goal(),
        with_desire_knobs([sun_knob]),
        with_share_state(share_trust_range.max),
        with_share_generosity(1),
        with_rts2_stats(),
    );
    worker.components.mana!.sun = sun;
    return worker;
}

test("a_deal_starts_as_her_goal_with_the_fresh_goal_bump", () => {
    const manager = manager_with_hall();
    const asker = spawn_sharer(manager, 0, 0);
    spawn_sharer(manager, 250, 6);
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), true);
    equal(asker.components.goal?.type, "meet");
    equal(asker.components.goal?.commitment, goal_commitment_bump);
});

test("a_worker_busy_with_a_far_more_important_goal_turns_the_deal_down", () => {
    const manager = manager_with_hall();
    const asker = spawn_sharer(manager, 0, 0);
    const listener = spawn_sharer(manager, 250, 6);
    asker.components.goal = { ...hold_at(900), score: goal_score(100000), commitment: goal_commitment_bump };
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
    equal(is_sharing(listener), false);
    equal(goal_x(asker), 900);
});

test("a_busy_giver_does_not_offer_her_meeting_either", () => {
    const manager = manager_with_hall();
    const asker = spawn_sharer(manager, 0, 0);
    const listener = spawn_sharer(manager, 250, 6);
    listener.components.goal = { ...hold_at(900), score: goal_score(100000), commitment: goal_commitment_bump };
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
    equal(is_sharing(listener), false);
});

test("a_far_more_important_goal_pulls_her_out_of_the_deal_and_lets_her_partner_go", () => {
    const manager = manager_with_hall();
    const asker = spawn_sharer(manager, 0, 0);
    const listener = spawn_sharer(manager, 250, 6);
    run_share_listen_round(manager, 10);
    equal(is_sharing(listener), true);
    listener.components.brain = { id: "commitment_test" };
    offers.first = { goal: hold_at(900), score: 100000 };
    offers.second = { goal: hold_at(500), score: 0 };
    new goal_system_definition().update(manager, test_rng(), 20);
    equal(goal_x(listener), 900);
    equal(is_sharing(listener), false);
    equal(is_sharing(asker), false);
    equal(asker.components.goal?.type, "idle");
});

test("a_small_distraction_does_not_pull_her_out_of_the_deal", () => {
    const manager = manager_with_hall();
    const asker = spawn_sharer(manager, 0, 0);
    const listener = spawn_sharer(manager, 250, 6);
    run_share_listen_round(manager, 10);
    listener.components.brain = { id: "commitment_test" };
    offers.first = { goal: hold_at(900), score: 1 };
    offers.second = { goal: hold_at(500), score: 0 };
    new goal_system_definition().update(manager, test_rng(), 20);
    equal(listener.components.goal?.type, "meet");
    equal(is_sharing(listener), true);
    equal(is_sharing(asker), true);
});
