import { sim_config } from "../../../sim_config";
import { upkeep_period_multiplier } from "../../07_data/upkeeps/upkeep_periods";

// The three tempo knobs from the Settings tab. Each is read live, so a change takes hold on the next tick.

// The choices the Settings tab offers for each knob.
export const rts2_tempo_steps: readonly number[] = [0.5, 1, 2, 4, 8];

export type rts2_tempo_knob_id_type = "base_ms_multiplier" | "need_speed_multiplier" | "spawners_multiplier";

export const rts2_tempo_knobs: readonly { id: rts2_tempo_knob_id_type; label: string }[] = [
    { id: "base_ms_multiplier", label: "Movement speed" },
    { id: "need_speed_multiplier", label: "Need speed" },
    { id: "spawners_multiplier", label: "Spawner speed" },
];

// A knob's value, never 0 or below, so nothing divides by 0.
export function rts2_tempo(id: rts2_tempo_knob_id_type): number {
    const value = sim_config.rts2[id];
    return value > 0 ? value : 1;
}

// How many times slower than its base period every need comes due: the fixed slowdown, divided by the need speed.
export function upkeep_live_multiplier(): number {
    return upkeep_period_multiplier / rts2_tempo("need_speed_multiplier");
}

// How many game hours a spawner takes to make one gush, with the spawner speed applied.
export function live_spawn_rate_hours(spawn_rate_hours: number): number {
    return spawn_rate_hours / rts2_tempo("spawners_multiplier");
}
