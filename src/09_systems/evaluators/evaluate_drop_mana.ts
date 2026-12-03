import { type goal_evaluator_type } from "../../01_types/goal_evaluator";
import { idle_goal_score } from "../../01_types/goal_score";

export const evaluate_drop_mana: goal_evaluator_type = () => {
    return {
        score: idle_goal_score,
        goal: {
            type: "idle" as const,
            assigner: "ai" as const,
            status: "progress" as const,
            score: idle_goal_score,
        },
    };
};
