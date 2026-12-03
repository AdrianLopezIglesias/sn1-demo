import { type goal_evaluator_type } from "../../01_types/goal_evaluator";
import { goal_score, idle_goal_score } from "../../01_types/goal_score";

export const evaluate_heal: goal_evaluator_type = (manager, entity) => {
    const awareness = entity.components.awareness;
    const attack = entity.components.attack;
    const traits = entity.components.personality?.traits;

    if (!traits?.has("healer") || !attack || !awareness || awareness.known_allies.size === 0) {
        return {
            score: idle_goal_score,
            goal: { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score },
        };
    }

    let best_target_id = null;

    for (const ally_id of awareness.known_allies) {
        const ally = manager.query(["hp"]).find((e) => e.id === ally_id);
        if (!ally) continue;

        const hp = ally.components.hp!;
        if (hp.current >= hp.max) continue;

        best_target_id = ally_id;
        break;
    }

    if (best_target_id === null) {
        return {
            score: idle_goal_score,
            goal: { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score },
        };
    }

    return {
        score: goal_score(80),
        goal: { type: "attack", assigner: "ai", status: "progress", score: goal_score(1), target_id: best_target_id },
    };
};
