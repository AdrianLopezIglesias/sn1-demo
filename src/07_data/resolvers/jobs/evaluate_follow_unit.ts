import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { goal_score } from "../../../01_types/goal_score";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";
import { unit_job } from "../../../03_helpers/rts2/rts2_duty";

export const evaluate_follow_unit: goal_evaluator_type = (manager, entity, rng) => {
    const idle = idle_proposal();
    const job = unit_job(entity);
    if (job?.kind !== "follow_unit") return idle;
    const target = manager.get(job.unit_id);
    if (!target?.components.location || target.id === entity.id) return idle;
    if (target.components.hp && target.components.hp.current <= 0) return idle;

    const current_goal = entity.components.goal;
    let angle = rng.generate(0, Math.PI * 2);
    if (current_goal?.type === "follow" && current_goal.target_id === job.unit_id) {
        angle = current_goal.angle;
    }

    return {
        score: goal_score(40),
        goal: {
            type: "follow" as const,
            assigner: "ai" as const,
            status: "progress" as const,
            score: goal_score(1),
            target_id: job.unit_id,
            angle,
        },
    };
};
