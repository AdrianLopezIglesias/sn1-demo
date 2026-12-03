import { pipe } from "remeda";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { rts2_seasons_component_type } from "../../01_types/components/rts2_seasons_component";
import type {
    rts2_season_definition_type,
    rts2_season_effect_key_type,
    rts2_season_range_type,
    rts2_season_spell_type,
} from "../../01_types/rts2/rts2_season";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { get_rts2_season, rts2_season_list } from "../../07_data/seasons/season_catalog";
import { with_rts2_seasons } from "../../04_builders/with_rts2_seasons";

function roll_range(rng: rng_definition, range: rts2_season_range_type): number {
    return rng.generate_int(Math.round(range.min), Math.round(range.max));
}

// The spell that comes after `previous` (or the first one when there is none).
// A spell never starts before `not_before`, so spells of one season never overlap.
export function roll_next_spell(
    def: rts2_season_definition_type,
    rng: rng_definition,
    previous: rts2_season_spell_type | undefined,
): rts2_season_spell_type {
    const occurrence = previous ? previous.occurrence + 1 : 0;
    const not_before = previous ? previous.ends_cycle : 0;
    const duration = Math.max(1, roll_range(rng, def.duration));
    let starts_cycle: number;
    if (def.kind === "cyclical") {
        const jitter = rng.generate_int(-def.start_jitter, def.start_jitter);
        starts_cycle = occurrence * def.period + def.anchor + jitter;
    } else {
        starts_cycle = not_before + roll_range(rng, def.gap);
    }
    starts_cycle = Math.max(not_before, starts_cycle);
    return { id: def.id, occurrence, starts_cycle, ends_cycle: starts_cycle + duration };
}

// Rolls forward every season whose spell has ended by `cycle`.
export function advance_seasons(seasons: rts2_seasons_component_type, rng: rng_definition, cycle: number): void {
    for (const def of rts2_season_list) {
        let spell = seasons.spells.find((s) => s.id === def.id);
        if (!spell) {
            spell = roll_next_spell(def, rng, undefined);
            seasons.spells.push(spell);
        }
        while (cycle >= spell.ends_cycle) {
            const next = roll_next_spell(def, rng, spell);
            Object.assign(spell, next);
        }
    }
}

export function is_spell_active(spell: rts2_season_spell_type, cycle: number): boolean {
    return cycle >= spell.starts_cycle && cycle < spell.ends_cycle;
}

export function find_rts2_seasons(manager: entity_manager_definition): rts2_seasons_component_type | undefined {
    return manager.query(["rts2_seasons"])[0]?.components.rts2_seasons;
}

export function ensure_rts2_seasons(manager: entity_manager_definition): rts2_seasons_component_type {
    return find_rts2_seasons(manager) ?? pipe(manager.spawn(), with_rts2_seasons()).components.rts2_seasons!;
}

export function active_season_ids(manager: entity_manager_definition, cycle: number): string[] {
    const seasons = find_rts2_seasons(manager);
    if (!seasons) return [];
    return seasons.spells.filter((s) => is_spell_active(s, cycle)).map((s) => s.id);
}

// The product of one effect over every active season. 1 when no season is active or there is no calendar.
export function season_mul(manager: entity_manager_definition, cycle: number, key: rts2_season_effect_key_type): number {
    let mul = 1;
    for (const id of active_season_ids(manager, cycle)) {
        mul *= get_rts2_season(id)?.effects[key] ?? 1;
    }
    return mul;
}

// How fast sources of one resource refill under the active seasons. 0 means they stop.
export function season_spawn_mul(manager: entity_manager_definition, cycle: number, resource_id: rts2_resource_id_type): number {
    let mul = 1;
    for (const id of active_season_ids(manager, cycle)) {
        const effects = get_rts2_season(id)?.effects;
        mul *= effects?.spawn_mul ?? 1;
        mul *= effects?.spawn_mul_by_resource?.[resource_id] ?? 1;
    }
    return mul;
}
