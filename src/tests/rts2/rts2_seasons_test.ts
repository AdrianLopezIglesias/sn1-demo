import { test } from "node:test";
import { equal } from "node:assert/strict";
import { rng_definition } from "../../02_engine/rng";
import type { rts2_season_spell_type } from "../../01_types/rts2/rts2_season";
import { advance_seasons, is_spell_active, roll_next_spell, season_mul, season_spawn_mul, ensure_rts2_seasons } from "../../03_helpers/rts2/rts2_seasons";
import { get_rts2_season, rts2_days_per_year } from "../../07_data/seasons/season_catalog";
import { empty_manager } from "./support/rts2_test_world";

function spells_of(id: string, count: number, seed: number): rts2_season_spell_type[] {
    const def = get_rts2_season(id)!;
    const rng = new rng_definition(seed);
    const out: rts2_season_spell_type[] = [];
    let prev: rts2_season_spell_type | undefined;
    for (let i = 0; i < count; i++) {
        prev = roll_next_spell(def, rng, prev);
        out.push(prev);
    }
    return out;
}

test("winter_lasts_80_to_100_days_once_a_year", () => {
    for (const spell of spells_of("winter", 200, 5)) {
        const length = spell.ends_cycle - spell.starts_cycle;
        equal(length >= 80 && length <= 100, true);
        const day_of_year = spell.starts_cycle - spell.occurrence * rts2_days_per_year;
        equal(day_of_year >= 275 - 18 && day_of_year <= 275 + 18, true);
    }
});

test("winters_never_overlap", () => {
    const spells = spells_of("winter", 200, 9);
    for (let i = 1; i < spells.length; i++) {
        equal(spells[i].starts_cycle >= spells[i - 1].ends_cycle, true);
    }
});

test("drought_lasts_2_days_after_a_7_to_90_day_gap", () => {
    const spells = spells_of("drought", 300, 7);
    let prev_end = 0;
    for (const spell of spells) {
        const length = spell.ends_cycle - spell.starts_cycle;
        const gap = spell.starts_cycle - prev_end;
        equal(length, 2);
        equal(gap >= 7 && gap <= 90, true);
        prev_end = spell.ends_cycle;
    }
});

test("the_calendar_catches_up_after_a_long_jump", () => {
    const seasons = { spells: [] as rts2_season_spell_type[] };
    const rng = new rng_definition(3);
    advance_seasons(seasons, rng, 5000);
    for (const spell of seasons.spells) {
        equal(spell.ends_cycle > 5000, true);
    }
});

test("season_mul_is_1_with_no_calendar_and_shrinks_in_winter", () => {
    const manager = empty_manager();
    equal(season_mul(manager, 300, "speed_mul"), 1);
    const seasons = ensure_rts2_seasons(manager);
    seasons.spells.push({ id: "winter", occurrence: 0, starts_cycle: 10, ends_cycle: 20 });
    equal(is_spell_active(seasons.spells[0], 15), true);
    equal(season_mul(manager, 15, "speed_mul"), get_rts2_season("winter")!.effects.speed_mul);
    equal(season_mul(manager, 20, "speed_mul"), 1);
});

test("winter_stops_heat_fun_herb_and_drought_stops_water", () => {
    const manager = empty_manager();
    const seasons = ensure_rts2_seasons(manager);
    seasons.spells.push({ id: "winter", occurrence: 0, starts_cycle: 10, ends_cycle: 20 });
    seasons.spells.push({ id: "drought", occurrence: 0, starts_cycle: 30, ends_cycle: 40 });
    equal(season_spawn_mul(manager, 15, "heat"), 0);
    equal(season_spawn_mul(manager, 15, "fun"), 0);
    equal(season_spawn_mul(manager, 15, "herb"), 0);
    equal(season_spawn_mul(manager, 15, "water"), 1);
    equal(season_spawn_mul(manager, 35, "water"), 0);
    equal(season_spawn_mul(manager, 35, "sun"), 1);
    equal(season_spawn_mul(manager, 45, "heat"), 1);
});
