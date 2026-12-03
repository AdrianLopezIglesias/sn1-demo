import { type entity_manager_definition } from "../02_engine/entity_manager";
import { type entity_type } from "./entity";
import { type goal_component_type } from "./components/goal_component";
import type { goal_score_type } from "./goal_score";
import { type rng_definition } from "../02_engine/rng";

export type goal_evaluator_type = (
    manager: entity_manager_definition,
    entity: entity_type,
    rng: rng_definition,
    tick: number,
) => { score: goal_score_type; goal: goal_component_type };
