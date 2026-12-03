import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { sim_config } from "../../../sim_config";
import { with_speed } from "../../04_builders/with_speed";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { effective_speed } from "../../03_helpers/rts2/rts2_modifiers";
import { live_spawn_rate_hours } from "../../03_helpers/rts2/rts2_tempo";
import { get_rts2_upkeep } from "../../07_data/upkeeps/upkeep_catalog";
import { rts2_upkeep_ids } from "../../01_types/rts2/rts2_upkeep";
import { empty_manager } from "./support/rts2_test_world";

// Runs the body with one knob set, then puts it back, so other tests keep the default.
function with_knob(id: "base_ms_multiplier" | "need_speed_multiplier" | "spawners_multiplier", value: number, body: () => void): void {
    const before = sim_config.rts2[id];
    sim_config.rts2[id] = value;
    try {
        body();
    } finally {
        sim_config.rts2[id] = before;
    }
}

test("movement_speed_multiplies_a_worker_speed_live", () => {
    const manager = empty_manager();
    const worker = pipe(manager.spawn(), with_speed(0.7), with_rts2_duty("civilian", [], null));
    with_knob("base_ms_multiplier", 1, () => equal(effective_speed(worker, 0), 0.7));
    with_knob("base_ms_multiplier", 4, () => equal(effective_speed(worker, 0), 2.8));
});

test("movement_speed_leaves_units_without_a_duty_alone", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_speed(1.5));
    with_knob("base_ms_multiplier", 4, () => equal(effective_speed(unit, 0), 1.5));
});

// Sun's base period is 1 hour, stretched 4 times: every 4 hours at need speed 1, every 2 hours at need speed 2.
test("need_speed_shortens_every_need_period_live", () => {
    const sun = get_rts2_upkeep(rts2_upkeep_ids.sun)!;
    with_knob("need_speed_multiplier", 1, () => equal(sun.period_hours, 4));
    with_knob("need_speed_multiplier", 2, () => {
        equal(sun.period_hours, 2);
        equal(sun.description.startsWith("every 2 hours"), true);
    });
});

test("spawner_speed_divides_the_time_between_gushes_live", () => {
    with_knob("spawners_multiplier", 1, () => equal(live_spawn_rate_hours(21), 21));
    with_knob("spawners_multiplier", 4, () => equal(live_spawn_rate_hours(21), 5.25));
});
