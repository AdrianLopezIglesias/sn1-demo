import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { goal_score } from "../../../01_types/goal_score";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";
import { unit_job } from "../../../03_helpers/rts2/rts2_duty";

export const evaluate_defend_hold: goal_evaluator_type = (_manager, entity) => {
    const idle = idle_proposal();
    const job = unit_job(entity);
    if (job?.kind !== "defend_point") return idle;
    return {
        score: goal_score(20),
        goal: {
            type: "hold" as const,
            assigner: "ai" as const,
            status: "progress" as const,
            score: goal_score(1),
            x: job.x,
            y: job.y,
        },
    };
};
