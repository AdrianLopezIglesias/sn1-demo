import { type goal_evaluator_type } from "../../01_types/goal_evaluator";
import { evaluate_idle } from "./evaluate_idle";
import { evaluate_attack } from "./evaluate_attack";
import { evaluate_attack_cohesive } from "./evaluate_attack_cohesive";
import { evaluate_heal } from "./evaluate_heal";
import { evaluate_flee } from "./evaluate_flee";
import { evaluate_heal_cohesive } from "./evaluate_heal_cohesive";
import { evaluate_pick_mana } from "./evaluate_pick_mana";
import { evaluate_drop_mana } from "./evaluate_drop_mana";
import { evaluate_explore } from "../../07_data/resolvers/jobs/evaluate_explore";

export { rts2_inner_resolvers, rts2_job_resolver_packs, rts2_job_resolvers } from "../../07_data/resolvers/packs";

export const evaluator_registry: Record<string, goal_evaluator_type[]> = {
    standard: [evaluate_idle, evaluate_attack, evaluate_heal, evaluate_pick_mana, evaluate_drop_mana, evaluate_explore],
    strategic: [
        evaluate_idle,
        evaluate_heal_cohesive,
        evaluate_flee,
        evaluate_attack_cohesive,
        evaluate_pick_mana,
        evaluate_drop_mana,
        evaluate_explore,
    ],
    pragmatic: [
        evaluate_idle,
        evaluate_heal_cohesive,
        evaluate_flee,
        evaluate_attack_cohesive,
        evaluate_pick_mana,
        evaluate_drop_mana,
        evaluate_explore,
    ],
    rts2: [],
};
