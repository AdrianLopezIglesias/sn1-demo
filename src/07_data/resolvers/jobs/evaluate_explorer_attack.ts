import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";
import { unit_job } from "../../../03_helpers/rts2/rts2_duty";
import { evaluate_attack } from "../../../09_systems/evaluators/evaluate_attack";

export const evaluate_explorer_attack: goal_evaluator_type = (manager, entity, rng, tick) => {
    if (unit_job(entity)?.kind !== "explore_and_conquest_near_base") {
        return idle_proposal();
    }
    return evaluate_attack(manager, entity, rng, tick);
};
