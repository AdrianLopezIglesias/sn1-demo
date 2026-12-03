import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { entity_type } from "../../01_types/entity";
import type { nav_mesh_generator_definition } from "../map/nav_mesh_generator";
import { get_entity_center } from "../math/geometry";
import { sim_config } from "../../../sim_config";
import { rts2_bag_held } from "../rts2/rts2_policy";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";

// Walls stop her at her body's radius from their face; this is used if her body has no collision circle.
const fallback_radius = 6;

// Walking pace in world pixels per real second, and with Shift held. Workers walk about 45.
export const hero_walk_speed = 140;
export const hero_run_speed = 230;

// Radians turned per pixel the mouse moves.
export const hero_mouse_turn = 0.0025;

// How wide she sees, in radians (about 66 degrees, the classic Doom width).
export const hero_field_of_view = 1.15;

// Walls are this tall in world pixels, and her eyes sit halfway up them.
export const hero_wall_height = 44;

// Systems that draw the world from the sky sit in this range of priorities. They rest while she is in first person.
export const sky_layer_first_priority = 9;
export const sky_layer_last_priority = 20;

export function is_hero(entity: entity_type): boolean {
    return entity.components.first_person !== undefined;
}

// True while the player is inside this worker. Her brain rests then: nothing picks, acts on or walks her goals.
export function is_player_steered(entity: entity_type): boolean {
    return entity.components.first_person?.active === true;
}

export function find_hero(manager: entity_manager_definition): entity_type | undefined {
    return manager.query(["first_person"])[0];
}

export function first_person_is_on(manager: entity_manager_definition): boolean {
    return find_hero(manager)?.components.first_person?.active === true;
}

// Her body's radius. A worker's location is the top-left corner of her collision circle.
export function hero_radius(hero: entity_type): number {
    const col = hero.components.collision;
    return col?.shape === "circle" ? col.radius : fallback_radius;
}

export function hero_center(hero: entity_type): { x: number; y: number } {
    const loc = hero.components.location!;
    const r = hero_radius(hero);
    return { x: loc.x.value + r, y: loc.y.value + r };
}

export function find_nav_grid(manager: entity_manager_definition): nav_mesh_generator_definition | undefined {
    return manager.query(["nav_mesh"])[0]?.components.nav_mesh?.generator;
}

// A wall is any cell of the nav grid that is not floor. The raw grid is used, without the margin the pathfinder adds.
export function is_wall_at(grid: nav_mesh_generator_definition, x: number, y: number): boolean {
    return grid.is_blocked_world(x, y, false);
}

// True when a circle of the hero's size at (x, y) touches no wall.
export function hero_fits_at(grid: nav_mesh_generator_definition, x: number, y: number, r: number): boolean {
    return (
        !is_wall_at(grid, x - r, y - r) &&
        !is_wall_at(grid, x + r, y - r) &&
        !is_wall_at(grid, x - r, y + r) &&
        !is_wall_at(grid, x + r, y + r)
    );
}

// How far to either side of where she looks a spawner may stand and still be the one she reaches for, in radians.
const reach_half_angle = 0.45;

// The spawner she would pick from with E: the nearest one within the workers' pick range, roughly in front of her.
// The floating button and the E key both ask this, so they always agree.
export function hero_pick_target(manager: entity_manager_definition, hero: entity_type): entity_type | undefined {
    const fp = hero.components.first_person;
    if (!fp) return undefined;
    const eye = hero_center(hero);
    const range = sim_config.rts2.map.mana.pick_range;
    let best: entity_type | undefined;
    let best_distance = Infinity;
    for (const spawner of manager.query(["rts2_mana_generator", "location"])) {
        const at = get_entity_center(spawner);
        const dx = at.x - eye.x;
        const dy = at.y - eye.y;
        const distance = Math.hypot(dx, dy);
        if (distance > range || distance >= best_distance) continue;
        let turn = Math.atan2(dy, dx) - fp.yaw;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        if (Math.abs(turn) > reach_half_angle) continue;
        best = spawner;
        best_distance = distance;
    }
    return best;
}

// What E would do on the spawner in reach: pick everything it holds (as much as her bag has room for),
// or nothing because it is empty or her bag is full.
export type hero_pick_offer_type = {
    spawner: entity_type;
    resource_id: rts2_resource_id_type;
    amount: number;
    state: "pick" | "empty" | "bag_full";
};

export function hero_pick_offer(manager: entity_manager_definition, hero: entity_type): hero_pick_offer_type | undefined {
    const spawner = hero_pick_target(manager, hero);
    const gen = spawner?.components.rts2_mana_generator;
    const bag = hero.components.mana;
    if (!spawner || !gen || !bag) return undefined;
    const room = Math.max(0, bag.maximum - rts2_bag_held(bag));
    const amount = Math.min(gen.stored, room);
    const state = gen.stored <= 0 ? "empty" : room <= 0 ? "bag_full" : "pick";
    return { spawner, resource_id: gen.resource_id, amount, state };
}
