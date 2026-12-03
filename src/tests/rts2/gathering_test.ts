import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import { pipe } from "remeda";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_sight } from "../../04_builders/with_rts2_sight";
import { with_location } from "../../04_builders/with_location";
import { with_team } from "../../04_builders/with_team";
import { with_controllable } from "../../04_builders/with_controllable";
import { learn_room } from "../../03_helpers/rts2/rts2_sight";
import { rts2_room_at } from "../../03_helpers/rts2/rts2_room_lookup";
import { rts2_ticks_per_hour } from "../../03_helpers/rts2/rts2_clock";
import { gathering_allows_goal, gathering_is_on, gathering_room, gathering_spot } from "../../03_helpers/rts2/rts2_gathering";
import { evaluate_gathering } from "../../07_data/resolvers/inners/evaluate_gathering";
import { gathering_every_hours, gathering_hours, gathering_stand_score, gathering_travel_hours, gathering_walk_score } from "../../07_data/identities/gathering";
import { empty_manager, spawn_bag_unit, test_rng } from "./support/rts2_test_world";

// Three rooms in a row: a [0, 1000], b [1100, 2100] in the middle of the map, c [2200, 3200].
function world(): entity_manager_definition {
    const manager = empty_manager();
    const rooms = [["a", 0, ["b"]], ["b", 1100, ["a", "c"]], ["c", 2200, ["b"]]] as const;
    for (const [section_id, x, neighbors] of rooms) {
        pipe(manager.spawn(), (e) => {
            e.components.board_game_section = {
                kind: "chamber",
                section_id,
                section_type: "board_cell",
                chamber_role: "room",
                center: { x: x + 500, y: 0 },
                rects: [{ x, y: -500, w: 1000, h: 1000 }],
                neighbor_section_ids: [...neighbors],
            } as never;
            return e;
        });
    }
    // The team's base sits in a corner room, not the middle one.
    pipe(manager.spawn(), with_location(500, 0, 0), with_controllable("P1" as never, 100));
    return manager;
}

function worker_at(manager: entity_manager_definition, x: number) {
    return pipe(spawn_bag_unit(manager, x, 0, 50), with_rts2_duty("civilian", [], null), with_rts2_sight(), with_team("P1" as never));
}

const hour = () => rts2_ticks_per_hour();

test("a_gathering_is_the_last_hours_of_each_cycle_with_time_to_travel_first", () => {
    const starts = gathering_every_hours - gathering_hours - gathering_travel_hours;
    equal(gathering_is_on(0), false);
    equal(gathering_is_on((starts - 0.5) * hour()), false);
    equal(gathering_is_on((starts + 0.5) * hour()), true);
    equal(gathering_is_on((gathering_every_hours - gathering_hours + 0.5) * hour()), true);
    equal(gathering_is_on((gathering_every_hours + 0.5) * hour()), false);
    equal(gathering_is_on((2 * gathering_every_hours - 0.5) * hour()), true);
});

test("everyone_gathers_in_the_central_room_and_stands_by_once_there", () => {
    const manager = world();
    const during = (gathering_every_hours - 1) * hour();
    equal(gathering_room(manager), "b");
    // She stands far off in a and has never seen b: she still walks to the middle room.
    const away = worker_at(manager, 300);
    learn_room(away, "a");
    const walk = evaluate_gathering(manager, away, test_rng(), during);
    equal(walk.goal.type, "hold");
    equal(walk.score, gathering_walk_score);
    const spot = gathering_spot(manager, away)!;
    equal(rts2_room_at(manager, spot.x, spot.y), "b");
    // Once she stands in the central room, standing by is worth little, so trading there still wins.
    const there = worker_at(manager, 1600);
    learn_room(there, "b");
    equal(evaluate_gathering(manager, there, test_rng(), during).score, gathering_stand_score);
    // Outside a gathering, nothing is proposed.
    equal(evaluate_gathering(manager, there, test_rng(), 0).goal.type, "idle");
});

test("during_a_gathering_she_only_takes_goals_inside_the_central_room", () => {
    const manager = world();
    const worker = worker_at(manager, 1600);
    learn_room(worker, "a");
    learn_room(worker, "b");
    const during = (gathering_every_hours - 1) * hour();
    const inside = { type: "hold", assigner: "ai", status: "progress", score: 1, x: 1700, y: 0 } as never;
    const outside = { type: "hold", assigner: "ai", status: "progress", score: 1, x: 500, y: 0 } as never;
    ok(gathering_allows_goal(manager, worker, inside, during));
    equal(gathering_allows_goal(manager, worker, outside, during), false);
    // Outside a gathering, both are allowed.
    ok(gathering_allows_goal(manager, worker, outside, 0));
});
