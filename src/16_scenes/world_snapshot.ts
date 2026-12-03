import type { component_map_type } from "../01_types/component_map";
import type { entity_type } from "../01_types/entity";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { million_point_range_definition } from "../03_helpers/ranges/million_point_range";

const skip_components = new Set(["nav_mesh", "isovist"]);

export type world_snapshot_type = {
    next_id: number;
    tick: number;
    rng_state: number;
    entities: { id: number; components: Record<string, unknown> }[];
};

export function is_world_snapshot(value: unknown): value is world_snapshot_type {
    if (!value || typeof value !== "object") return false;
    const v = value as Record<string, unknown>;
    return typeof v.next_id === "number" && typeof v.tick === "number" && typeof v.rng_state === "number" && Array.isArray(v.entities);
}

export function capture_world_snapshot(manager: entity_manager_definition, rng: rng_definition, tick: number): world_snapshot_type {
    const entities: world_snapshot_type["entities"] = [];
    for (const entity of manager.query([])) {
        const dumped = dump_components(entity);
        if (!dumped) continue;
        entities.push({ id: entity.id, components: dumped });
    }
    return {
        next_id: manager.get_next_id(),
        tick,
        rng_state: rng.get_state(),
        entities,
    };
}

export function restore_world_snapshot(manager: entity_manager_definition, snapshot: world_snapshot_type): void {
    let max_id = -1;
    for (const row of snapshot.entities) {
        if (typeof row.id !== "number") continue;
        manager.restore(row.id, revive_components(row.components));
        if (row.id > max_id) max_id = row.id;
    }
    manager.set_next_id(Math.max(snapshot.next_id, max_id + 1));
}

function dump_components(entity: entity_type): Record<string, unknown> | null {
    const keys = Object.keys(entity.components);
    if (keys.length === 0) return null;
    if (keys.every((key) => skip_components.has(key))) return null;
    const out: Record<string, unknown> = {};
    for (const key of keys) {
        if (skip_components.has(key)) continue;
        const value = entity.components[key as keyof component_map_type];
        if (value === undefined) continue;
        out[key] = dump_value(value);
    }
    return Object.keys(out).length === 0 ? null : out;
}

function dump_value(value: unknown): unknown {
    if (value == null || typeof value !== "object") return value;
    if (value instanceof Set) return [...value];
    if (value instanceof Map) {
        const out: Record<string, unknown> = {};
        for (const [key, item] of value.entries()) {
            out[String(key)] = dump_value(item);
        }
        return out;
    }
    const rec = value as Record<string, unknown>;
    if (typeof rec.value === "number" && typeof rec.set === "function") {
        return rec.value;
    }
    if (Array.isArray(value)) return value.map(dump_value);
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(rec)) {
        if (typeof item === "function") continue;
        out[key] = dump_value(item);
    }
    return out;
}

function revive_components(raw: Record<string, unknown>): Partial<component_map_type> {
    const out: Partial<component_map_type> = {};
    for (const [key, value] of Object.entries(raw)) {
        if (skip_components.has(key)) continue;
        if (key === "location") {
            const loc = revive_location(value);
            if (loc) out.location = loc;
            continue;
        }
        if (key === "personality") {
            const traits = as_array((value as { traits?: unknown })?.traits);
            out.personality = { traits: new Set(traits as never) };
            continue;
        }
        if (key === "awareness") {
            const rec = (value ?? {}) as {
                known_enemies?: unknown;
                known_allies?: unknown;
            };
            out.awareness = {
                known_enemies: new Set(as_array(rec.known_enemies) as number[]),
                known_allies: new Set(as_array(rec.known_allies) as number[]),
            };
            continue;
        }
        if (key === "memory") {
            const rec = (value ?? {}) as {
                chunks?: unknown;
                last_evaluated_scores?: unknown;
            };
            out.memory = {
                chunks: as_map(rec.chunks, (k) => k),
                last_evaluated_scores: rec.last_evaluated_scores ? as_map(rec.last_evaluated_scores, (k) => k) : undefined,
            };
            continue;
        }
        if (key === "team_zone_memory") {
            out.team_zone_memory = {
                zones: as_map((value as { zones?: unknown })?.zones, (k) => Number(k)),
            };
            continue;
        }
        if (key === "keyboard_input") {
            const rec = (value ?? {}) as {
                mouse?: { x: number; y: number };
                world_mouse?: { x: number; y: number };
                wheel_delta?: number;
            };
            out.keyboard_input = {
                held: new Set(),
                pressed: new Set(),
                released: new Set(),
                mouse: rec.mouse ?? { x: 0, y: 0 },
                world_mouse: rec.world_mouse ?? { x: 0, y: 0 },
                wheel_delta: rec.wheel_delta ?? 0,
                mouse_delta: { x: 0, y: 0 },
                pointer_locked: false,
            };
            continue;
        }
        if (key === "attention_state") {
            const rec = (value ?? {}) as {
                windowed_entity_ids?: unknown;
            } & Record<string, unknown>;
            out.attention_state = {
                ...(rec as never),
                windowed_entity_ids: new Set(as_array(rec.windowed_entity_ids) as number[]),
            };
            continue;
        }
        if (key === "goal") {
            out.goal = revive_goal(value) as component_map_type["goal"];
            continue;
        }
        if (key === "command_queue") {
            out.command_queue = { commands: [], immediate: [] };
            continue;
        }
        (out as Record<string, unknown>)[key] = value;
    }
    return out;
}

function revive_goal(value: unknown): unknown {
    if (!value || typeof value !== "object") return value;
    const goal = { ...(value as Record<string, unknown>) };
    if (goal.target && is_xyz(goal.target)) {
        goal.target = revive_location(goal.target);
    }
    return goal;
}

function revive_location(value: unknown): component_map_type["location"] | undefined {
    if (!is_xyz(value)) return undefined;
    return {
        x: new million_point_range_definition(num(value.x)),
        y: new million_point_range_definition(num(value.y)),
        z: new million_point_range_definition(num(value.z)),
    };
}

function is_xyz(value: unknown): value is { x: unknown; y: unknown; z: unknown } {
    return !!value && typeof value === "object" && "x" in value && "y" in value && "z" in value;
}

function num(value: unknown): number {
    if (typeof value === "number") return value;
    if (value && typeof value === "object" && "value" in value) {
        const inner = (value as { value: unknown }).value;
        if (typeof inner === "number") return inner;
    }
    return 0;
}

function as_array(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function as_map<K extends string | number, V>(value: unknown, key: (raw: string) => K): Map<K, V> {
    const out = new Map<K, V>();
    if (!value || typeof value !== "object") return out;
    for (const [raw, item] of Object.entries(value as Record<string, V>)) {
        out.set(key(raw), item);
    }
    return out;
}
