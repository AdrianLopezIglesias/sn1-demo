import { type goal_evaluator_type } from "../../01_types/goal_evaluator";
import { idle_goal_score } from "../../01_types/goal_score";

export const evaluate_idle: goal_evaluator_type = () => {
    return {
        score: idle_goal_score,
        goal: { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score },
    };
};
