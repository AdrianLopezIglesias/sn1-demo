import type { goal_handler_type } from "./goal_handler";
import { idle_goal_score } from "../../01_types/goal_score";
import { distance } from "../../03_helpers/math/geometry";
import type { goal_roam_type } from "../../01_types/components/goal_component";

export const roam_goal_handler: goal_handler_type = {
    execute(_manager, unit) {
        const goal = unit.components.goal as goal_roam_type;
        const current_path = unit.components.path;

        const tx = goal.target.x.value;
        const ty = goal.target.y.value;
        const loc = unit.components.location!;
        const col = unit.components.collision;

        let radius = 5;
        if (col?.shape === "circle") {
            radius = col.radius;
        } else if (col?.shape === "rectangle") {
            radius = Math.max(col.width, col.height) / 2;
        }

        const dist_to_target = distance(loc.x.value, loc.y.value, tx, ty);
        const arrival_tolerance = radius * 2;

        const is_path_exhausted =
            current_path && current_path.waypoints.length > 0 && current_path.current_index >= current_path.waypoints.length;

        if (dist_to_target <= arrival_tolerance || is_path_exhausted) {
            unit.components.goal = { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score };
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
                tx,
                ty,
            ) > 25;

        if (needs_new_path) {
            unit.components.path = {
                waypoints: [{ x: tx, y: ty }],
                current_index: 0,
            };
        }
    },
};
