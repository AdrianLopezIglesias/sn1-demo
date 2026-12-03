import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { million_point_range_definition } from "../03_helpers/ranges/million_point_range";
import { with_pointer } from "../04_builders/with_pointer";
import { pipe } from "remeda";
import { goal_score } from "../01_types/goal_score";

export const issue_order_command: command_handler_type = {
    execute(manager: entity_manager_definition, _rng, tick, payload) {
        if (!payload) return;

        const unit_ids = payload.unit_ids as number[];
        const units = manager.query(["goal", "team"]).filter((u) => unit_ids.includes(u.id));
        const target_id = payload.target_id as number | null;
        const x = payload.x as number;
        const y = payload.y as number;
        const mode = payload.mode as string;

        for (const unit of units) {
            unit.components.path = undefined;

            const is_healer = unit.components.personality?.traits.has("healer");

            if (mode === "attack" && target_id !== null && !is_healer) {
                unit.components.goal = { type: "attack", assigner: "user", status: "progress", score: goal_score(100), target_id };
            } else if (mode === "heal" && target_id !== null && is_healer) {
                unit.components.goal = { type: "attack", assigner: "user", status: "progress", score: goal_score(100), target_id };
            } else if (mode === "follow" && target_id !== null) {
                unit.components.goal = {
                    type: "follow",
                    assigner: "user",
                    status: "progress",
                    score: goal_score(100),
                    target_id,
                    angle: 0,
                };
            } else {
                unit.components.goal = {
                    type: "roam",
                    assigner: "user",
                    status: "progress",
                    score: goal_score(100),
                    target: {
                        x: new million_point_range_definition(x),
                        y: new million_point_range_definition(y),
                        z: new million_point_range_definition(0),
                    },
                };
            }
        }

        const color = target_id !== null ? "red" : "green";
        pipe(manager.spawn(), with_pointer(x, y, color, tick));
    },
};
