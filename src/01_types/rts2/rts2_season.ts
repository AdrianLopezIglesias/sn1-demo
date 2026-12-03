import type { rts2_resource_id_type } from "./rts2_resource_id";

// Seasons are world-wide spells of weather. Each cycle counts as one day.
// A cyclical season comes back once a year at about the same time (winter).
// A random season comes back after a random gap (drought).

export type rts2_season_range_type = { min: number; max: number };

// What an active season does to the world. Every value multiplies; missing means 1.
export type rts2_season_effects_type = {
    speed_mul?: number;
    spawn_mul?: number;
    // Refill of the sources of these resources only, on top of spawn_mul.
    spawn_mul_by_resource?: Partial<Record<rts2_resource_id_type, number>>;
};

export type rts2_season_effect_key_type = "speed_mul" | "spawn_mul";

type rts2_season_base_type = {
    id: string;
    description: string;
    duration: rts2_season_range_type;
    effects: rts2_season_effects_type;
};

// Once every `period` days. The year's start day is `anchor`, moved up to `start_jitter` days either way.
export type rts2_cyclical_season_type = rts2_season_base_type & {
    kind: "cyclical";
    period: number;
    anchor: number;
    start_jitter: number;
};

// Starts `gap` days after the previous one ended (the first one: after day 0).
export type rts2_random_season_type = rts2_season_base_type & {
    kind: "random";
    gap: rts2_season_range_type;
};

export type rts2_season_definition_type = rts2_cyclical_season_type | rts2_random_season_type;

// The current or next spell of one season. Active while starts_cycle <= cycle < ends_cycle.
export type rts2_season_spell_type = {
    id: string;
    occurrence: number;
    starts_cycle: number;
    ends_cycle: number;
};
