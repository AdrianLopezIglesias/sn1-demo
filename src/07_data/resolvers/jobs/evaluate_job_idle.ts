import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";

export const evaluate_job_idle: goal_evaluator_type = () => {
    return idle_proposal();
};
