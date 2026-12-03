import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { entity_type } from "../01_types/entity";
import type { rng_definition } from "../02_engine/rng";
import type { board_game_chamber_section_type } from "../01_types/components/board_game_section_component";
import { rts2_hours_to_ticks } from "../03_helpers/rts2/rts2_clock";
import { random_point_in_rects } from "../03_helpers/boardgame/chamber_geometry";
import { get_entity_center } from "../03_helpers/math/geometry";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import { can_read_skill, grant_skill, has_skill_access } from "../03_helpers/rts2/rts2_mastery";
import { spawn_rts2_recipe_scroll } from "../08_spwaners/spawn_rts2_recipe_scroll";
import { rts2_craft_skill_ids } from "../07_data/skills/skill_catalog";
import {
    recipe_scroll_kept_if_unreadable,
    recipe_scroll_max_on_map,
    recipe_scroll_pickup_radius,
    recipe_scroll_spawn_every_hours,
} from "../07_data/skills/recipe_scrolls";

// Recipes on the map.
// While fewer than the most lie on the map, one new recipe appears every interval, in a random room,
// teaching a random learnable skill.
// The first worker who steps on a recipe she does not know yet picks it up, and it is gone.
// If her aptitudes reach the skill's minimums, she gets access to it with 0 mastery points.
// If not, she learns nothing (and the recipe stays only when recipe_scroll_kept_if_unreadable is on).

function spawn_one(manager: entity_manager_definition, rng: rng_definition, tick: number): boolean {
    const rooms: board_game_chamber_section_type[] = [];
    for (const ent of manager.query(["board_game_section"])) {
        const section = ent.components.board_game_section!;
        if (section.kind === "chamber" && section.chamber_role === "room") rooms.push(section);
    }
    if (rooms.length === 0 || rts2_craft_skill_ids.length === 0) return false;
    const room = rooms[rng.generate_int(0, rooms.length - 1)]!;
    const skill_id = rts2_craft_skill_ids[rng.generate_int(0, rts2_craft_skill_ids.length - 1)]!;
    const point = random_point_in_rects(room.rects, rng, 24);
    spawn_rts2_recipe_scroll(manager, point.x, point.y, skill_id, tick);
    return true;
}

// A worker who can learn: alive, not driven by the player, with skills and mastery.
function can_pick(worker: entity_type): boolean {
    if (worker.components.controllable) return false;
    if (worker.components.rts2_mastery === undefined) return false;
    return !unit_is_dead(worker);
}

// The closest worker in reach who does not know the recipe's skill yet, or null.
function picker_for(workers: readonly entity_type[], scroll: entity_type): entity_type | null {
    const at = get_entity_center(scroll);
    const skill_id = scroll.components.rts2_recipe_scroll!.skill_id;
    let best: entity_type | null = null;
    let best_dist = recipe_scroll_pickup_radius;
    for (const worker of workers) {
        if (has_skill_access(worker, skill_id)) continue;
        const c = get_entity_center(worker);
        const dist = Math.hypot(c.x - at.x, c.y - at.y);
        if (dist > best_dist) continue;
        best = worker;
        best_dist = dist;
    }
    return best;
}

export function create_rts2_recipe_scroll_system(): system_type {
    let last_spawn_tick: number | null = null;
    return {
        update(manager, rng, tick) {
            if (last_spawn_tick === null) last_spawn_tick = tick;
            const scrolls = manager.query(["rts2_recipe_scroll", "location"]);
            const due = tick - last_spawn_tick >= rts2_hours_to_ticks(recipe_scroll_spawn_every_hours);
            if (due && scrolls.length < recipe_scroll_max_on_map) {
                spawn_one(manager, rng, tick);
                last_spawn_tick = tick;
            }
            if (scrolls.length === 0) return;
            const workers = manager.query(["rts2_skills", "location"]).filter(can_pick);
            for (const scroll of [...scrolls]) {
                const worker = picker_for(workers, scroll);
                if (worker === null) continue;
                const skill_id = scroll.components.rts2_recipe_scroll!.skill_id;
                const readable = can_read_skill(worker, skill_id);
                if (readable) {
                    grant_skill(worker, skill_id);
                }
                if (readable || !recipe_scroll_kept_if_unreadable) {
                    manager.destroy(scroll.id);
                }
            }
        },
    };
}
