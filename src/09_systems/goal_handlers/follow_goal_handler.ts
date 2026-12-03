import type { goal_handler_type } from "./goal_handler";
import { idle_goal_score } from "../../01_types/goal_score";
import { distance, get_entity_center } from "../../03_helpers/math/geometry";
import type { goal_follow_type } from "../../01_types/components/goal_component";

export const follow_goal_handler: goal_handler_type = {
    execute(manager, unit) {
        const goal = unit.components.goal as goal_follow_type;
        const current_path = unit.components.path;
        const my_center = get_entity_center(unit);

        const target = manager.query(["location", "collision"]).find((e) => e.id === goal.target_id);

        if (!target) {
            unit.components.goal = { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score };
            return;
        }

        const target_center = get_entity_center(target);
        const target_col = target.components.collision;
        let leader_radius = 5;

        if (target_col?.shape === "circle") {
            leader_radius = target_col.radius;
        } else if (target_col?.shape === "rectangle") {
            leader_radius = Math.max(target_col.width, target_col.height) / 2;
        }

        const my_col = unit.components.collision;
        let my_radius = 5;

        if (my_col?.shape === "circle") {
            my_radius = my_col.radius;
        } else if (my_col?.shape === "rectangle") {
            my_radius = Math.max(my_col.width, my_col.height) / 2;
        }

        const static_buffer = 50;
        const offset_dist = leader_radius * 2 + my_radius * 2 + static_buffer;

        const target_x = target_center.x + Math.cos(goal.angle) * offset_dist;
        const target_y = target_center.y + Math.sin(goal.angle) * offset_dist;

        const dist_to_spot = distance(my_center.x, my_center.y, target_x, target_y);

        if (dist_to_spot < 15) {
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
                target_x,
                target_y,
            ) > 25;

        if (needs_new_path) {
            unit.components.path = {
                waypoints: [{ x: target_x, y: target_y }],
                current_index: 0,
            };
        }
    },
};
