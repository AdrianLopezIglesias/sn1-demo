// src/04_builders/with_goal.ts
import { type entity_type } from "../01_types/entity";
import { type goal_component_type } from "../01_types/components/goal_component";
import { idle_goal_score } from "../01_types/goal_score";

export const with_goal =
    (initial_goal?: goal_component_type) =>
    (e: entity_type): entity_type => {
        e.components.goal = initial_goal ?? {
            type: "idle",
            assigner: "ai",
            status: "progress",
            score: idle_goal_score,
        };
        return e;
    };
