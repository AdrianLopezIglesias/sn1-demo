import type { goal_handler_type } from "./goal_handler";
import { distance, get_entity_center } from "../../03_helpers/math/geometry";
import type { goal_attack_type } from "../../01_types/components/goal_component";
import { idle_goal_score } from "../../01_types/goal_score";

export const attack_goal_handler: goal_handler_type = {
    execute(manager, unit) {
        const goal = unit.components.goal as goal_attack_type;
        const current_path = unit.components.path;
        const my_center = get_entity_center(unit);

        const target = manager.query(["location", "collision"]).find((e) => e.id === goal.target_id);

        if (!target) {
            unit.components.goal = { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score };
            return;
        }

        const target_center = get_entity_center(target);
        const dx = target_center.x - my_center.x;
        const dy = target_center.y - my_center.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const range = unit.components.attack?.range ?? 50;

        if (dist <= range) {
            unit.components.action = { type: "attack", target_id: goal.target_id };
            unit.components.path = undefined;
        } else {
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
        }
    },
};
