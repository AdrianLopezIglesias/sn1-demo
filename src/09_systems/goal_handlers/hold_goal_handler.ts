import type { goal_handler_type } from "./goal_handler";
import { distance, get_entity_center } from "../../03_helpers/math/geometry";
import type { goal_hold_type } from "../../01_types/components/goal_component";

export const hold_goal_handler: goal_handler_type = {
    execute(_manager, unit) {
        const goal = unit.components.goal as goal_hold_type;
        const current_path = unit.components.path;
        const my_center = get_entity_center(unit);
        const dist = distance(my_center.x, my_center.y, goal.x, goal.y);

        if (dist < 80) {
            unit.components.path = undefined;
            unit.components.action = { type: "none" };
            return;
        }

        const needs_new_path =
            !current_path ||
            current_path.waypoints.length === 0 ||
            distance(
                current_path.waypoints[current_path.waypoints.length - 1].x,
                current_path.waypoints[current_path.waypoints.length - 1].y,
                goal.x,
                goal.y,
            ) > 25;

        if (needs_new_path) {
            unit.components.path = {
                waypoints: [{ x: goal.x, y: goal.y }],
                current_index: 0,
            };
        }
    },
};
