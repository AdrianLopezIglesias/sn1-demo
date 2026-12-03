import { test } from "node:test";
import { deepEqual, equal, ok } from "node:assert/strict";
import { pipe } from "remeda";
import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_sight } from "../../04_builders/with_rts2_sight";
import { with_rts2_mana_generator } from "../../04_builders/with_rts2_mana_generator";
import { with_location } from "../../04_builders/with_location";
import { with_team } from "../../04_builders/with_team";
import { with_hp } from "../../04_builders/with_hp";
import { with_desire_knobs } from "../../04_builders/with_desire_knobs";
import { with_share_state } from "../../04_builders/with_share_state";
import { with_share_generosity } from "../../04_builders/with_share_generosity";
import { share_trust_range, trade_pick_priority_factor } from "../../07_data/identities/share";
import { heard_trade_wants } from "../../03_helpers/rts2/rts2_trade_picks";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import {
    frontier_room_ids,
    knows_room,
    learn_room,
    curiosity_gain_progress,
    explore_cost,
    explore_cost_for,
    explore_outlook,
    explorer_cost,
    learn_room_paying,
    next_room_to_explore,
    sees_entity,
    walkable_room_check,
} from "../../03_helpers/rts2/rts2_sight";
import { rts2_room_at } from "../../03_helpers/rts2/rts2_room_lookup";
import { nearest_generator } from "../../03_helpers/rts2/rts2_resource_harvest";
import { rts2_sight_system } from "../../09_systems/rts2_sight_system";
import { gathering_room } from "../../03_helpers/rts2/rts2_gathering";
import { rts2_curiosity_system } from "../../09_systems/rts2_curiosity_system";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { rts2_hours_to_ticks } from "../../03_helpers/rts2/rts2_clock";
import { send_share_offers, share_meet_point, wishlist_for } from "../../03_helpers/rts2/rts2_share";
import { run_harvest_calls } from "../../03_helpers/rts2/rts2_harvest_call";
import { evaluate_explore_rooms } from "../../07_data/resolvers/inners/evaluate_explore_rooms";
import { curiosity_gain, curiosity_gain_hours, curiosity_start, explorer_cost_base, explorer_cost_rooms_per_step, explore_cost_base, explore_cost_resource_id, explore_cost_ring_distance, explore_cost_step, explore_room_score } from "../../07_data/identities/sight";
import { empty_manager, spawn_bag_unit, test_rng } from "./support/rts2_test_world";

// A row of rooms, each 1000 wide with a 100 gap (a wall or doorway) between them:
// a [0, 1000], b [1100, 2100], c [2200, 3200], and d [3300, 4300] only next to c.
function spawn_room(manager: entity_manager_definition, section_id: string, x: number, neighbors: string[]): void {
    pipe(manager.spawn(), (e) => {
        e.components.board_game_section = {
            kind: "chamber",
            section_id,
            section_type: "board_cell",
            chamber_role: "room",
            center: { x: x + 500, y: 0 },
            rects: [{ x, y: -500, w: 1000, h: 1000 }],
            neighbor_section_ids: neighbors,
        } as never;
        return e;
    });
}

function world(): entity_manager_definition {
    const manager = empty_manager();
    spawn_room(manager, "a", 0, ["b"]);
    spawn_room(manager, "b", 1100, ["a", "c"]);
    spawn_room(manager, "c", 2200, ["b", "d"]);
    spawn_room(manager, "d", 3300, ["c"]);
    return manager;
}

function spawn_worker(manager: entity_manager_definition, x: number): entity_type {
    return pipe(spawn_bag_unit(manager, x, 0, 50), with_rts2_duty("civilian", [], null), with_rts2_sight());
}

function spawn_sun_spawner(manager: entity_manager_definition, x: number): entity_type {
    return pipe(
        manager.spawn(),
        with_location(x, 0, 0),
        with_rts2_mana_generator({ resource_id: "sun", kind: "slow", spawn_rate_hours: 1, max_storage: 10, spawn_quantity: 1, spawn_progress: 0, stored: 5 }),
    );
}

test("a_newborn_learns_her_room_and_the_road_to_the_gathering", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    equal(knows_room(worker, "a"), false);
    rts2_sight_system.update(manager, test_rng(), 0);
    // "b" is the central room of this two-room world: she is born knowing the way there.
    equal(gathering_room(manager), "b");
    equal(knows_room(worker, "a"), true);
    equal(knows_room(worker, "b"), true);
    equal(rts2_room_at(manager, 1050, 0), null);
});

test("a_worker_who_already_knows_a_room_is_not_taught_the_road", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    learn_room(worker, "a");
    rts2_sight_system.update(manager, test_rng(), 0);
    equal(knows_room(worker, "a"), true);
    equal(knows_room(worker, "b"), false);
});

test("she_only_sees_spawners_in_rooms_she_knows", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    learn_room(worker, "a");
    const far_sun = spawn_sun_spawner(manager, 1600);
    equal(sees_entity(manager, worker, far_sun), false);
    equal(nearest_generator(manager, worker, ["sun"]), null);
    learn_room(worker, "b");
    equal(sees_entity(manager, worker, far_sun), true);
    equal(nearest_generator(manager, worker, ["sun"])?.id, far_sun.id);
});

test("she_explores_the_closest_unknown_room_next_to_the_ones_she_knows", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    // Exploring costs curiosity; she has plenty.
    worker.components.mana!.curiosity = 20;
    learn_room(worker, "a");
    deepEqual(frontier_room_ids(manager, worker), ["b"]);
    equal(next_room_to_explore(manager, worker), "b");
    learn_room(worker, "b");
    equal(next_room_to_explore(manager, worker), "c");
    const proposal = evaluate_explore_rooms(manager, worker, test_rng(), 0);
    equal(proposal.goal.type, "roam");
    equal(proposal.score, explore_room_score);
    if (proposal.goal.type === "roam") equal(proposal.goal.target.x.value, 2700);
    // Every room known: nothing left to explore, so she proposes standing idle.
    learn_room(worker, "c");
    learn_room(worker, "d");
    equal(next_room_to_explore(manager, worker), null);
    equal(evaluate_explore_rooms(manager, worker, test_rng(), 0).goal.type, "idle");
});

test("her_paths_only_cross_rooms_she_knows_and_the_one_she_is_exploring", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    // Exploring costs curiosity; she has plenty.
    worker.components.mana!.curiosity = 20;
    learn_room(worker, "a");
    const can_walk = walkable_room_check(manager, worker)!;
    ok(can_walk(500, 0));
    // The gap between rooms is not a room: she may cross it.
    ok(can_walk(1050, 0));
    equal(can_walk(1600, 0), false);
    // Once she is on her way to explore b, b opens up to her, but c stays closed.
    const proposal = evaluate_explore_rooms(manager, worker, test_rng(), 0);
    worker.components.goal = proposal.goal;
    const exploring = walkable_room_check(manager, worker)!;
    ok(exploring(1600, 0));
    equal(exploring(2700, 0), false);
});

test("she_only_hears_a_share_request_from_the_room_she_stands_in", () => {
    const manager = world();
    // Set up like the share tests: same team, a sun knob, full trust and full generosity, so the listener gives.
    const sharer = (x: number, sun: number) =>
        pipe(
            spawn_worker(manager, x),
            with_team("P1" as never),
            with_hp(10),
            with_desire_knobs([{ resource_id: "sun", importance: 20, too_little: 2, enough: 6 }]),
            with_share_state(share_trust_range.max),
            with_share_generosity(1),
            (e) => {
                e.components.mana!.sun = sun;
                return e;
            },
        );
    const listener = sharer(900, 5);
    const asker = sharer(1200, 0);
    learn_room(listener, "a");
    learn_room(listener, "b");
    learn_room(asker, "b");
    asker.components.share_state!.wishes = wishlist_for(asker);
    send_share_offers(manager, [listener, asker]);
    // The asker stands in b and the listener in a: even though she knows b, she does not hear him.
    equal(asker.components.share_state!.offers.length, 0);
    // Once she walks into b, the same request is heard and she can answer it.
    listener.components.location!.x.set(1300);
    send_share_offers(manager, [listener, asker]);
    equal(asker.components.share_state!.offers.length, 1);
});

test("two_workers_agree_to_meet_in_a_room_both_of_them_know", () => {
    const manager = world();
    const left = spawn_worker(manager, 500);
    const right = spawn_worker(manager, 2700);
    // Each knows her own room and b; c is only known to the right one.
    learn_room(left, "a");
    learn_room(left, "b");
    learn_room(right, "b");
    learn_room(right, "c");
    // Their walk (a, b, c) does not go through rooms both know, so they meet in the shared room closest to halfway: b.
    equal(share_meet_point(manager, left, right)?.room_id, "b");
    // With no room in common, they cannot agree on a place.
    const stranger = spawn_worker(manager, 3800);
    learn_room(stranger, "d");
    equal(share_meet_point(manager, left, stranger), null);
});

test("she_only_hears_a_harvest_call_from_a_room_she_has_explored", () => {
    const manager = world();
    const listener = pipe(spawn_worker(manager, 900), with_team("P1" as never));
    const caller = pipe(spawn_worker(manager, 1200), with_team("P1" as never));
    learn_room(listener, "a");
    learn_room(caller, "b");
    const sun = spawn_sun_spawner(manager, 1600);
    caller.components.goal = { type: "pickMana", assigner: "ai", status: "progress", score: 1 as never, target_id: sun.id, cargo: [] } as never;
    run_harvest_calls(manager, 10);
    equal(listener.components.harvest_calls?.heard[caller.id], undefined);
    learn_room(listener, "b");
    run_harvest_calls(manager, 11);
    equal(listener.components.harvest_calls?.heard[caller.id]?.target_id, sun.id);
});

test("she_picks_what_the_teammates_she_can_hear_are_asking_for", () => {
    const manager = world();
    const sharer = (x: number, knob_id: "sun") =>
        pipe(
            spawn_worker(manager, x),
            with_team("P1" as never),
            with_hp(10),
            with_desire_knobs([{ resource_id: knob_id, importance: 20, too_little: 2, enough: 6 }]),
            with_share_state(share_trust_range.max),
            with_share_generosity(1),
        );
    // She has no needs of her own (no identity), so any sun she picks is for the teammate in her room who asks for it.
    const picker = pipe(
        spawn_bag_unit(manager, 300, 0, 50),
        with_rts2_sight(),
        with_team("P1" as never),
        with_hp(10),
        with_share_state(share_trust_range.max),
        with_share_generosity(1),
    );
    const asker = sharer(700, "sun");
    learn_room(picker, "a");
    learn_room(asker, "a");
    asker.components.share_state!.wishes = [{ resource_id: "sun", quantity: 1, urgency: 20 }];
    const sun = spawn_sun_spawner(manager, 400);
    const wants = heard_trade_wants(manager, picker);
    // Her own minimum of sun is 0, so she wants to hold one per asker.
    deepEqual(wants, [{ resource_id: "sun", askers: 1, urgency: 20, quantity: 1, priority: 20 * trade_pick_priority_factor }]);
    const proposal = evaluate_self_harvest(manager, picker, test_rng(), 0);
    equal(proposal.goal.type, "pickMana");
    if (proposal.goal.type === "pickMana") equal(proposal.goal.target_id, sun.id);
    // Once she holds one, the asker's wish is covered and she stops picking for it.
    picker.components.mana!.sun = 1;
    equal(evaluate_self_harvest(manager, picker, test_rng(), 0).goal.type, "idle");
    // An asker in a room she has never walked into is not heard, so there is nothing to pick for.
    pipe(asker, with_location(1600, 0, 0));
    learn_room(asker, "b");
    deepEqual(heard_trade_wants(manager, picker), []);
});

test("rooms_cost_more_sun_to_explore_the_further_they_are_from_the_middle", () => {
    const manager = empty_manager();
    // The middle room at 0, and two rooms 4500 out on each side: the box around them is centred on 0.
    spawn_room(manager, "w", -5000, ["m"]);
    spawn_room(manager, "m", -500, ["w", "e"]);
    spawn_room(manager, "e", 4000, ["m"]);
    deepEqual(explore_cost(manager, "m"), { resource_id: explore_cost_resource_id, amount: explore_cost_base });
    const rings = Math.floor(4500 / explore_cost_ring_distance);
    equal(explore_cost(manager, "e").amount, explore_cost_base + rings * explore_cost_step);
    equal(explore_cost(manager, "e").amount, explore_cost(manager, "w").amount);
});

test("she_pays_curiosity_to_explore_and_waits_when_she_has_none", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    worker.components.mana!.curiosity = 0;
    // Her birth room is free.
    learn_room_paying(manager, worker, "a");
    equal(knows_room(worker, "a"), true);
    // No curiosity: she cannot explore yet.
    equal(next_room_to_explore(manager, worker), null);
    // Her price for b: the room's own price plus her worker price (she knows 1 room, so the lowest: explorer_cost_base).
    const cost = explore_cost_for(manager, worker, "b");
    equal(cost.resource_id, "curiosity");
    equal(cost.amount, explore_cost(manager, "b").amount + explorer_cost_base);
    worker.components.mana!.curiosity = cost.amount - 1;
    equal(next_room_to_explore(manager, worker), null);
    worker.components.mana!.curiosity = cost.amount;
    equal(next_room_to_explore(manager, worker), "b");
    // Walking into b teaches it to her and costs its price.
    learn_room_paying(manager, worker, "b");
    equal(knows_room(worker, "b"), true);
    equal(worker.components.mana!.curiosity, 0);
});

test("every_worker_is_born_with_curiosity_and_gains_one_a_day", () => {
    const manager = world();
    const worker = spawn_unit(manager, test_rng(), "P1", 500, 0, ["aggressive"], "civilian", undefined, undefined, "civilian", { sex: "female" });
    equal(worker.components.mana!.curiosity, curiosity_start);
    const day = rts2_hours_to_ticks(curiosity_gain_hours);
    rts2_curiosity_system.update(manager, test_rng(), 1);
    rts2_curiosity_system.update(manager, test_rng(), day - 1);
    equal(worker.components.mana!.curiosity, curiosity_start);
    rts2_curiosity_system.update(manager, test_rng(), day + 5);
    equal(worker.components.mana!.curiosity, curiosity_start + curiosity_gain);
    // Two days later in one look (a long pause between runs): both days are paid.
    rts2_curiosity_system.update(manager, test_rng(), day * 3 + 1);
    equal(worker.components.mana!.curiosity, curiosity_start + 3 * curiosity_gain);
});


test("her_curiosity_outlook_says_whether_she_can_explore_and_how_close_her_next_gain_is", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    learn_room(worker, "a");
    worker.components.mana!.curiosity = 0;
    const waiting = explore_outlook(manager, worker);
    equal(waiting.next, null);
    equal(waiting.cheapest?.amount, explore_cost_for(manager, worker, "b").amount);
    worker.components.mana!.curiosity = 10;
    equal(explore_outlook(manager, worker).next, "b");
    const period = rts2_hours_to_ticks(curiosity_gain_hours);
    equal(curiosity_gain_progress(0), 0);
    equal(curiosity_gain_progress(period / 2), 0.5);
    equal(curiosity_gain_progress(period), 0);
});

test("her_worker_price_doubles_every_sixteen_rooms_she_knows", () => {
    const manager = world();
    const worker = spawn_worker(manager, 500);
    const prices: number[] = [];
    for (let known = 0; known < 6 * explorer_cost_rooms_per_step; known++) {
        if (known % explorer_cost_rooms_per_step === 0) prices.push(explorer_cost(worker));
        learn_room(worker, `room_${known}`);
    }
    deepEqual(prices, [1, 2, 4, 8, 16, 32]);
});
