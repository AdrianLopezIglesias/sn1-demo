import type { entity_type } from "../../01_types/entity";
import type { goal_component_type } from "../../01_types/components/goal_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { get_entity_center } from "../math/geometry";
import { rts2_map_center, rts2_room, rts2_room_at } from "./rts2_room_lookup";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import {
    curiosity_gain_hours,
    explore_cost_base,
    explore_cost_resource_id,
    explore_cost_ring_distance,
    explore_cost_step,
    explorer_cost_base,
    explorer_cost_growth,
    explorer_cost_rooms_per_step,
} from "../../07_data/identities/sight";
import { share_hearing_range } from "../../07_data/identities/share";
import { rts2_hours_to_ticks } from "./rts2_clock";
import { rts2_hops_between } from "./rts2_spatial_cache";

// Sight: a worker knows only the rooms she has walked into, and sees spawners only in those rooms.
// A unit without sight (a base, a soldier from an older save) knows the whole map.

export function has_sight(unit: entity_type): boolean {
    return unit.components.rts2_sight !== undefined;
}

export function knows_room(unit: entity_type, room_id: string): boolean {
    const sight = unit.components.rts2_sight;
    return sight === undefined || sight.known_rooms[room_id] === true;
}

export function known_room_ids(unit: entity_type): string[] {
    return Object.keys(unit.components.rts2_sight?.known_rooms ?? {});
}

// Adds the room to what she knows. True when it was new to her.
export function learn_room(unit: entity_type, room_id: string): boolean {
    const sight = unit.components.rts2_sight;
    if (sight === undefined || sight.known_rooms[room_id] === true) return false;
    sight.known_rooms[room_id] = true;
    return true;
}

// The room she stands in now, or null between rooms.
export function room_of(manager: entity_manager_definition, entity: entity_type): string | null {
    const c = get_entity_center(entity);
    return rts2_room_at(manager, c.x, c.y);
}

// True when both stand in the same room right now. Between rooms (a doorway, a wall) nobody shares a room.
export function in_same_room(manager: entity_manager_definition, left: entity_type, right: entity_type): boolean {
    const room_id = room_of(manager, left);
    return room_id !== null && room_id === room_of(manager, right);
}

// True when she hears his share signal: they stand in the same room,
// or he stands within share_hearing_range of her and each of them knows the room the other stands in.
export function hears_share_signal(manager: entity_manager_definition, listener: entity_type, speaker: entity_type): boolean {
    if (in_same_room(manager, listener, speaker)) return true;
    const a = get_entity_center(listener);
    const b = get_entity_center(speaker);
    if (Math.hypot(a.x - b.x, a.y - b.y) > share_hearing_range) return false;
    return sees_entity(manager, listener, speaker) && sees_entity(manager, speaker, listener);
}

// True when she can see this thing: it sits in a room she knows (or outside every room, or she has no sight).
export function sees_entity(manager: entity_manager_definition, unit: entity_type, target: entity_type): boolean {
    if (!has_sight(unit)) return true;
    const room_id = room_of(manager, target);
    return room_id === null || knows_room(unit, room_id);
}

// The rooms she does not know yet that touch a room she knows: where she can go exploring.
export function frontier_room_ids(manager: entity_manager_definition, unit: entity_type): string[] {
    const frontier = new Set<string>();
    for (const known_id of known_room_ids(unit)) {
        for (const next_id of rts2_room(manager, known_id)?.neighbor_section_ids ?? []) {
            if (!knows_room(unit, next_id)) frontier.add(next_id);
        }
    }
    return [...frontier];
}

// A small, stable number for a worker and a room, so equally close rooms are spread across workers instead of shared.
function spread(unit_id: number, room_id: string): number {
    let hash = unit_id * 2654435761;
    for (let i = 0; i < room_id.length; i++) hash = Math.imul(hash ^ room_id.charCodeAt(i), 16777619);
    return (hash >>> 0) / 4294967296;
}

// ---------- the price of exploring ----------

export type explore_cost_type = { resource_id: rts2_resource_id_type; amount: number };

// The room's own price: explore_cost_base at the middle of the map, explore_cost_step more per ring further out.
// What she pays is this plus her worker price (explore_cost_for).
export function explore_cost(manager: entity_manager_definition, room_id: string): explore_cost_type {
    const center = rts2_room(manager, room_id)?.center;
    const middle = rts2_map_center(manager);
    let rings = 0;
    if (center !== undefined && middle !== null) {
        rings = Math.floor(Math.hypot(center.x - middle.x, center.y - middle.y) / explore_cost_ring_distance);
    }
    return { resource_id: explore_cost_resource_id as rts2_resource_id_type, amount: explore_cost_base + rings * explore_cost_step };
}

// What exploring this room costs her: the room's own price plus her worker price, which doubles
// every explorer_cost_rooms_per_step rooms she already knows.
export function explorer_cost(unit: entity_type): number {
    const steps = Math.floor(known_room_ids(unit).length / explorer_cost_rooms_per_step);
    return explorer_cost_base * explorer_cost_growth ** steps;
}

export function explore_cost_for(manager: entity_manager_definition, unit: entity_type, room_id: string): explore_cost_type {
    const room = explore_cost(manager, room_id);
    return { resource_id: room.resource_id, amount: room.amount + explorer_cost(unit) };
}

// What she holds of the resource exploring costs.
function held_for_exploring(unit: entity_type, resource_id: string): number {
    const held = (unit.components.mana as Record<string, unknown> | undefined)?.[resource_id];
    return typeof held === "number" ? held : 0;
}

export function can_afford_room(manager: entity_manager_definition, unit: entity_type, room_id: string): boolean {
    const cost = explore_cost_for(manager, unit, room_id);
    return held_for_exploring(unit, cost.resource_id) >= cost.amount;
}

// She learns the room she stands in. Every room after her first (her birth room) is paid for as she learns it.
// Her paths only reach a new room by exploring it, so this is where the price of exploring is paid.
// True when the room was new to her.
export function learn_room_paying(manager: entity_manager_definition, unit: entity_type, room_id: string): boolean {
    const first_room = known_room_ids(unit).length === 0;
    // Read before she learns it: her worker price is set by the rooms she knew before this one.
    const cost = explore_cost_for(manager, unit, room_id);
    if (!learn_room(unit, room_id)) return false;
    if (first_room) return true;
    const bag = unit.components.mana as Record<string, number> | undefined;
    if (bag !== undefined) bag[cost.resource_id] = Math.max(0, (bag[cost.resource_id] ?? 0) - cost.amount);
    return true;
}

// The frontier room she explores next: the fewest hops from where she stands, ties spread by her id,
// among the ones she has the curiosity to pay for. Null when none is left or she cannot afford any yet.
export function next_room_to_explore(manager: entity_manager_definition, unit: entity_type): string | null {
    const here = room_of(manager, unit) ?? known_room_ids(unit)[0] ?? null;
    let best: { room_id: string; hops: number; tie: number } | null = null;
    for (const room_id of frontier_room_ids(manager, unit)) {
        if (!can_afford_room(manager, unit, room_id)) continue;
        const hops = here === null ? 0 : (rts2_hops_between(manager, here, room_id) ?? Number.POSITIVE_INFINITY);
        const tie = spread(unit.id, room_id);
        if (best === null || hops < best.hops || (hops === best.hops && tie < best.tie)) best = { room_id, hops, tie };
    }
    return best?.room_id ?? null;
}

// The room her current goal sends her to explore, or null when she is not exploring.
export function queued_room(manager: entity_manager_definition, unit: entity_type): string | null {
    const goal = unit.components.goal;
    if (goal?.type !== "roam") return null;
    return rts2_room_at(manager, goal.target.x.value, goal.target.y.value);
}

// Where her paths may go: the rooms she knows, the one she is on her way to explore, and the space between rooms.
// Null for a unit without sight: she may go anywhere.
export function walkable_room_check(manager: entity_manager_definition, unit: entity_type): ((x: number, y: number) => boolean) | null {
    if (!has_sight(unit)) return null;
    const queued = queued_room(manager, unit);
    return (x, y) => {
        const room_id = rts2_room_at(manager, x, y);
        return room_id === null || room_id === queued || knows_room(unit, room_id);
    };
}

// Where a goal sends her, or null for a goal that goes nowhere (idle) or whose target is gone.
export function goal_target_point(manager: entity_manager_definition, goal: goal_component_type): { x: number; y: number } | null {
    switch (goal.type) {
        case "roam":
        case "go": {
            const target = goal.target;
            if ("components" in target) return get_entity_center(target);
            return { x: target.x.value, y: target.y.value };
        }
        case "hold":
        case "meet":
            return { x: goal.x, y: goal.y };
        case "idle":
            return null;
        default: {
            const target_id = (goal as { target_id?: number | null }).target_id;
            if (target_id === undefined || target_id === null) return null;
            const target = manager.get(target_id);
            return target === undefined ? null : get_entity_center(target);
        }
    }
}

// True when she may walk to where this goal sends her: a room she knows, the space between rooms,
// or, for exploring (roam), the unknown room it sends her to discover.
export function can_walk_to_goal(manager: entity_manager_definition, unit: entity_type, goal: goal_component_type): boolean {
    if (!has_sight(unit) || goal.type === "roam") return true;
    const point = goal_target_point(manager, goal);
    if (point === null) return true;
    const room_id = rts2_room_at(manager, point.x, point.y);
    return room_id === null || knows_room(unit, room_id);
}

// ---------- what she can see about her exploring ----------

// How far she is toward her next curiosity gain, from 0 (just gained) to 1 (about to gain). The same clock for everyone.
export function curiosity_gain_progress(tick: number): number {
    const period = rts2_hours_to_ticks(curiosity_gain_hours);
    return (tick % period) / period;
}

// What her exploring looks like right now:
// exploring: the room she is on her way to explore (or null). next: the room she would explore next, if she can pay.
// cheapest: the price of the cheapest room next to her known ones (null when none is left to explore).
export function explore_outlook(
    manager: entity_manager_definition,
    unit: entity_type,
): { exploring: string | null; next: string | null; cheapest: explore_cost_type | null } {
    let cheapest: explore_cost_type | null = null;
    for (const room_id of frontier_room_ids(manager, unit)) {
        const cost = explore_cost_for(manager, unit, room_id);
        if (cheapest === null || cost.amount < cheapest.amount) cheapest = cost;
    }
    return { exploring: queued_room(manager, unit), next: next_room_to_explore(manager, unit), cheapest };
}
