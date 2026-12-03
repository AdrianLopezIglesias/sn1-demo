import type { rts2_season_definition_type } from "../../01_types/rts2/rts2_season";

export const rts2_days_per_year = 365;

// About 90 of every 365 days. The start moves up to 18 days either way (10% of the year), the length is 80 to 100.
// Workers walk slower, and heat, fun and herb sources stop refilling.
const winter: rts2_season_definition_type = {
    kind: "cyclical",
    id: "winter",
    description: "cold days; workers walk slower; heat, fun and herb sources stop refilling",
    period: rts2_days_per_year,
    anchor: 275,
    start_jitter: 18,
    duration: { min: 80, max: 100 },
    effects: { speed_mul: 0.85, spawn_mul_by_resource: { heat: 0, fun: 0, herb: 0 } },
};

// Lasts 2 days: a short dry spell, since the colony already has enough to fight. The next one starts 7 to 90 days after the last one ended.
// Water sources stop refilling.
const drought: rts2_season_definition_type = {
    kind: "random",
    id: "drought",
    description: "dry days; water sources stop refilling",
    gap: { min: 7, max: 90 },
    duration: { min: 2, max: 2 },
    effects: { spawn_mul_by_resource: { water: 0 } },
};

export const rts2_season_list: readonly rts2_season_definition_type[] = [winter, drought];

export function get_rts2_season(id: string): rts2_season_definition_type | undefined {
    return rts2_season_list.find((def) => def.id === id);
}
