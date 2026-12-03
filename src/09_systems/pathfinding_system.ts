import { type system_type } from "../02_engine/tick_engine";
import { idle_goal_score } from "../01_types/goal_score";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { calculate_grid_path } from "../03_helpers/ai/astar";
import { walkable_room_check } from "../03_helpers/rts2/rts2_sight";
import type { nav_mesh_generator_definition } from "../03_helpers/map/nav_mesh_generator";
import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_missing, is_number } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { is_player_steered } from "../03_helpers/first_person/first_person";

export class pathfinding_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const movers = manager.query(["location", "path"]);
        const nav_meshes = manager.query(["nav_mesh"]);
        const no_nav = is(nav_meshes.length, "equal_to", 0);
        if (no_nav) {
            return;
        }
        const nav_holder = nav_meshes[0];
        if (is_missing(nav_holder)) {
            return;
        }
        const nav_mesh = get_property(nav_holder, "components.nav_mesh.generator") as nav_mesh_generator_definition;
        if (is_missing(nav_mesh)) {
            return;
        }
        for (const unit of movers) {
            // The player walks her; no path is planned for her meanwhile.
            if (is_player_steered(unit)) {
                continue;
            }
            const waypoint_count = get_property(unit, "components.path.waypoints.length", 0);
            const current_index = get_property(unit, "components.path.current_index", 0);
            const path_is_not_an_intent = not(all_of(is(waypoint_count, "equal_to", 1), is(current_index, "equal_to", 0)));
            if (path_is_not_an_intent) {
                continue;
            }
            const unit_has_no_location = is_missing(unit, "components.location");
            if (unit_has_no_location) {
                continue;
            }
            const start = get_entity_center(unit);
            const destination_x = get_property(unit, "components.path.waypoints.0.x");
            const destination_y = get_property(unit, "components.path.waypoints.0.y");
            const destination_is_missing = not(all_of(is_number(destination_x), is_number(destination_y)));
            if (destination_is_missing) {
                continue;
            }
            let unit_radius = 5;
            const collision_radius = get_property(unit, "components.collision.radius");
            if (is_number(collision_radius)) {
                unit_radius = collision_radius;
            }
            // A worker with sight only walks rooms she knows, plus the one she is on her way to explore.
            // A goal that still points into a room she may not enter ends here, instead of searching every cell she can reach.
            const can_walk = walkable_room_check(manager, unit);
            if (can_walk !== null && !can_walk(destination_x as number, destination_y as number)) {
                unit.components.goal = { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score };
                unit.components.path = undefined;
                continue;
            }
            const new_waypoints = calculate_grid_path(
                start.x,
                start.y,
                destination_x as number,
                destination_y as number,
                nav_mesh,
                unit_radius,
                can_walk,
            );
            const path_was_not_found = is(new_waypoints.length, "equal_to", 0);
            if (path_was_not_found) {
                continue;
            }
            unit.components.path = {
                waypoints: new_waypoints,
                current_index: 0,
            };
        }
    }
}
