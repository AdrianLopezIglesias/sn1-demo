import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { goal_component_type } from "../../01_types/components/goal_component";
import { gathering_every_hours, gathering_hours, gathering_spread, gathering_travel_hours } from "../../07_data/identities/gathering";
import { rts2_ticks_per_hour } from "./rts2_clock";
import { distance } from "../math/geometry";
import { rts2_map_center, rts2_room, rts2_room_at, rts2_rooms } from "./rts2_room_lookup";
import { goal_target_point, has_sight, learn_room } from "./rts2_sight";
import { rts2_room_path } from "./rts2_spatial_cache";

// True while a gathering is on, travel included: from gathering_travel_hours before the stay
// to the end of each gathering_every_hours cycle of game time.
export function gathering_is_on(tick: number): boolean {
    const hours = tick / rts2_ticks_per_hour();
    const into_cycle = hours % gathering_every_hours;
    return into_cycle >= gathering_every_hours - gathering_hours - gathering_travel_hours;
}

// The time left until the next gathering starts (travel included), or until the current one ends, in hours.
export function gathering_hours_left(tick: number): number {
    const hours = tick / rts2_ticks_per_hour();
    const into_cycle = hours % gathering_every_hours;
    const starts = gathering_every_hours - gathering_hours - gathering_travel_hours;
    return gathering_is_on(tick) ? gathering_every_hours - into_cycle : starts - into_cycle;
}

// The central room: the room at the middle of the map, or the room whose middle is closest to it
// when the middle falls on a wall. Every worker of every team gathers there. Null in a world without rooms.
export function gathering_room(manager: entity_manager_definition): string | null {
    const center = rts2_map_center(manager);
    if (center === null) return null;
    const at_center = rts2_room_at(manager, center.x, center.y);
    if (at_center !== null) return at_center;
    let best: { room_id: string; dist: number } | null = null;
    for (const room of rts2_rooms(manager)) {
        const dist = distance(center.x, center.y, room.center.x, room.center.y);
        if (best === null || dist < best.dist) best = { room_id: room.section_id, dist };
    }
    return best?.room_id ?? null;
}

// Her spot at the gathering: around the central room's middle, each worker at her own angle, so they spread out.
// Kept inside the rectangle of the room its middle stands in, so the spot is always in that room. Null without rooms.
export function gathering_spot(manager: entity_manager_definition, unit: entity_type): { x: number; y: number } | null {
    const room_id = gathering_room(manager);
    if (room_id === null) return null;
    const room = rts2_room(manager, room_id);
    if (room === undefined) return null;
    const c = room.center;
    const angle = unit.id * 2.399963;
    const spot = { x: c.x + Math.cos(angle) * gathering_spread, y: c.y + Math.sin(angle) * gathering_spread };
    const rect = room.rects.find((r) => c.x >= r.x && c.x <= r.x + r.w && c.y >= r.y && c.y <= r.y + r.h) ?? room.rects[0];
    if (rect === undefined) return spot;
    const inset = Math.min(30, rect.w / 2, rect.h / 2);
    return {
        x: Math.min(rect.x + rect.w - inset, Math.max(rect.x + inset, spot.x)),
        y: Math.min(rect.y + rect.h - inset, Math.max(rect.y + inset, spot.y)),
    };
}

// During a gathering she only takes goals inside the central room (or goals that go nowhere).
// Outside a gathering, or in a world without rooms, every goal is allowed.
export function gathering_allows_goal(manager: entity_manager_definition, unit: entity_type, goal: goal_component_type, tick: number): boolean {
    if (!has_sight(unit) || !gathering_is_on(tick)) return true;
    const room_id = gathering_room(manager);
    if (room_id === null) return true;
    const point = goal_target_point(manager, goal);
    if (point === null) return true;
    return rts2_room_at(manager, point.x, point.y) === room_id;
}

// Everyone knows the way to the gathering, like the way to the market square: a worker is born knowing
// every room on the shortest walk from her birth room to the central room, for free.
// Her paths only go through rooms she knows, so without the road she could not walk there, and would stand idle all gathering.
export function learn_road_to_gathering(manager: entity_manager_definition, unit: entity_type, birth_room_id: string): void {
    const room_id = gathering_room(manager);
    if (room_id === null) return;
    for (const road_id of rts2_room_path(manager, birth_room_id, room_id) ?? []) learn_room(unit, road_id);
}
