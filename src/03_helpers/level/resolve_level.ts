import { rng_definition } from "../../02_engine/rng";
import type { level_definition_type, resolved_level_type, resolved_roster_slot_type } from "../../01_types/level/level_definition";
import { champion_template_by_id } from "../../07_data/boardgame001_champions";

function shuffle_copy<T>(items: readonly T[], rng: rng_definition): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = out[i];
        out[i] = out[j];
        out[j] = tmp;
    }
    return out;
}

function slot_from_template(player_id: string, slot: string, template_id: string): resolved_roster_slot_type {
    const template = champion_template_by_id(template_id);
    return {
        player_id,
        slot,
        champion_id: `${player_id}_${slot}`,
        template_id,
        name: template?.name ?? template_id,
        move_ids: template ? [...template.move_ids] : [],
    };
}

function resolve_roster(def: level_definition_type, run_rng: rng_definition): resolved_roster_slot_type[] {
    if (def.roster.kind === "fixed") {
        const out: resolved_roster_slot_type[] = [];
        for (const [player_id, entries] of Object.entries(def.roster.players)) {
            for (const entry of entries) {
                out.push(slot_from_template(player_id, entry.slot, entry.template_id));
            }
        }
        return out;
    }

    const slots = ["C1", "C2", "C3"];
    const count = Math.max(1, Math.min(def.roster.slots_per_player, slots.length));
    const needed = count * def.roster.player_ids.length;
    const pool = def.roster.pool.length > 0 ? def.roster.pool : ["rune"];
    const drawn: string[] = [];
    while (drawn.length < needed) {
        drawn.push(...shuffle_copy(pool, run_rng));
    }

    const out: resolved_roster_slot_type[] = [];
    let cursor = 0;
    for (const player_id of def.roster.player_ids) {
        for (let i = 0; i < count; i++) {
            out.push(slot_from_template(player_id, slots[i], drawn[cursor]));
            cursor++;
        }
    }
    return out;
}

export function resolve_level(def: level_definition_type, roll_seed = Date.now() % 2147483646): resolved_level_type {
    const map_seed = def.map.kind === "fixed" ? def.map.seed : Math.max(1, roll_seed);
    const run_seed = def.run.seed;
    const run_rng = new rng_definition(run_seed);
    return {
        id: def.id,
        title: def.title,
        scene_id: def.scene_id,
        map_seed,
        run_seed,
        roster: resolve_roster(def, run_rng),
        tunables: { ...def.tunables },
    };
}

function is_resolved_roster_slot(value: unknown): value is resolved_roster_slot_type {
    if (!value || typeof value !== "object") return false;
    const v = value as Record<string, unknown>;
    return (
        typeof v.player_id === "string" &&
        typeof v.slot === "string" &&
        typeof v.champion_id === "string" &&
        typeof v.template_id === "string" &&
        typeof v.name === "string" &&
        Array.isArray(v.move_ids)
    );
}

export function read_stored_level_id(state: { data: Record<string, unknown> }): string | undefined {
    const bag = state.data.level;
    if (!bag || typeof bag !== "object") return undefined;
    const id = (bag as Record<string, unknown>).id;
    return typeof id === "string" ? id : undefined;
}

export function read_stored_resolved_level(state: { data: Record<string, unknown> }, level_id: string): resolved_level_type | undefined {
    const bag = state.data.level;
    if (!bag || typeof bag !== "object") return undefined;
    const v = bag as Record<string, unknown>;
    if (v.id !== level_id) return undefined;
    if (typeof v.title !== "string") return undefined;
    if (typeof v.scene_id !== "string") return undefined;
    if (typeof v.map_seed !== "number" || typeof v.run_seed !== "number") {
        return undefined;
    }
    if (!Array.isArray(v.roster) || !v.roster.every(is_resolved_roster_slot)) {
        return undefined;
    }
    const tunables = v.tunables && typeof v.tunables === "object" ? (v.tunables as resolved_level_type["tunables"]) : {};
    return {
        id: v.id,
        title: v.title,
        scene_id: v.scene_id,
        map_seed: v.map_seed,
        run_seed: v.run_seed,
        roster: v.roster,
        tunables,
    };
}

export function write_resolved_level(state: { data: Record<string, unknown> }, level: resolved_level_type): void {
    state.data.level = {
        id: level.id,
        title: level.title,
        scene_id: level.scene_id,
        map_seed: level.map_seed,
        run_seed: level.run_seed,
        roster: level.roster,
        tunables: level.tunables,
    };
}
