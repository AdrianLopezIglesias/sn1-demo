import type { goal_handler_type } from "./goal_handler";
import { idle_goal_score } from "../../01_types/goal_score";
import { distance, get_entity_center } from "../../03_helpers/math/geometry";
import type { goal_capture_type } from "../../01_types/components/goal_component";

export const capture_goal_handler: goal_handler_type = {
    execute(manager, unit) {
        const goal = unit.components.goal as goal_capture_type;
        const current_path = unit.components.path;
        const my_center = get_entity_center(unit);

        const target = manager.query(["location", "controllable"]).find((e) => e.id === goal.target_id);

        if (!target) {
            unit.components.goal = { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score };
            return;
        }

        const target_center = get_entity_center(target);
        const dist_to_target = distance(my_center.x, my_center.y, target_center.x, target_center.y);

        const target_ctrl = target.components.controllable;
        const capture_radius = target_ctrl ? target_ctrl.conversion_range : 30;

        if (dist_to_target < capture_radius * 0.8) {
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
                target_center.x,
                target_center.y,
            ) > 25;

        if (needs_new_path) {
            unit.components.path = {
                waypoints: [{ x: target_center.x, y: target_center.y }],
                current_index: 0,
            };
        }
    },
};
