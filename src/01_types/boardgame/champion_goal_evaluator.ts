import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { entity_type } from "../entity";
import type { champion_goal_evaluation_type } from "./champion_goal_types";

export type champion_goal_evaluator_type = (
    manager: entity_manager_definition,
    entity: entity_type,
    rng: rng_definition,
    tick: number,
) => champion_goal_evaluation_type | champion_goal_evaluation_type[];
