import { type goal_evaluator_type } from "../../01_types/goal_evaluator";
import { goal_score, idle_goal_score } from "../../01_types/goal_score";
import { get_best_target } from "../../03_helpers/ai/target_selection";

export const evaluate_attack: goal_evaluator_type = (manager, entity) => {
    const awareness = entity.components.awareness;
    const attack = entity.components.attack;
    const traits = entity.components.personality?.traits ?? new Set(["explorer"]);

    if (traits.has("healer") || !attack || !awareness || awareness.known_enemies.size === 0) {
        return {
            score: idle_goal_score,
            goal: { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score },
        };
    }

    const target_id = get_best_target(manager, entity, awareness.known_enemies);

    if (target_id === null) {
        return {
            score: idle_goal_score,
            goal: { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score },
        };
    }

    const score = traits.has("aggressive") ? goal_score(80) : goal_score(60);

    return {
        score,
        goal: {
            type: "attack",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id,
        },
    };
};
