import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { goal_score } from "../../../01_types/goal_score";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";
import { million_point_range_definition } from "../../../03_helpers/ranges/million_point_range";
import { next_room_to_explore } from "../../../03_helpers/rts2/rts2_sight";
import { rts2_room } from "../../../03_helpers/rts2/rts2_room_lookup";
import { explore_room_score, explore_wants_checked } from "../../identities/sight";
import type { entity_manager_definition } from "../../../02_engine/entity_manager";
import type { entity_type } from "../../../01_types/entity";
import { far_distance, inner_panic_score, product_goal_score } from "../../../03_helpers/ai/product_goal_score";
import { unit_needs_plan } from "../../../03_helpers/rts2/rts2_crafter";
import { knows_room, room_of } from "../../../03_helpers/rts2/rts2_sight";
import { rts2_gens_of_resource } from "../../../03_helpers/rts2/rts2_spatial_cache";

// True when she knows a spawner of this good, in a room she has explored, that has some stored right now.
function knows_stocked_source(manager: entity_manager_definition, entity: entity_type, resource_id: string): boolean {
    for (const gen of rts2_gens_of_resource(manager, resource_id)) {
        if ((gen.components.rts2_mana_generator?.stored ?? 0) <= 0) continue;
        const room_id = room_of(manager, gen);
        if (room_id === null || knows_room(entity, room_id)) return true;
    }
    return false;
}

// What looking for a good is worth to her: her most urgent want (among her first explore_wants_checked)
// that grows on spawners somewhere on the map but in none she knows with stock right now,
// scored like a pick at the far distance. A known stocked spawner, even a far one, always scores at least as much,
// so she only explores for a good she can't go and pick.
function explore_need_score(manager: entity_manager_definition, entity: entity_type): number {
    let best = 0;
    for (const want of unit_needs_plan(entity).priorities.slice(0, explore_wants_checked)) {
        if (rts2_gens_of_resource(manager, want.resource_id).length === 0) continue;
        if (knows_stocked_source(manager, entity, want.resource_id)) continue;
        best = Math.max(best, product_goal_score(inner_panic_score, far_distance, want.priority, 1, 0));
    }
    return best;
}

// She walks to the middle of an unknown room next to the ones she knows.
// Walking in teaches her the room (rts2_sight_system), and its spawners come into view.
// Barely above idle when she has nothing else to do; as high as her most urgent want when she knows no stocked spawner for it.
export const evaluate_explore_rooms: goal_evaluator_type = (manager, entity) => {
    const room_id = next_room_to_explore(manager, entity);
    if (room_id === null) return idle_proposal();
    const center = rts2_room(manager, room_id)?.center;
    if (center === undefined) return idle_proposal();
    const score = goal_score(Math.max(explore_room_score, explore_need_score(manager, entity)));
    return {
        score,
        goal: {
            type: "roam",
            assigner: "ai",
            status: "progress",
            score,
            target: {
                x: new million_point_range_definition(center.x),
                y: new million_point_range_definition(center.y),
                z: new million_point_range_definition(0),
            },
        },
    };
};
