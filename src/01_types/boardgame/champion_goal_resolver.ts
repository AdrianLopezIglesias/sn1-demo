import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { entity_type } from "../entity";

export type champion_goal_resolver_type = {
    execute(manager: entity_manager_definition, entity: entity_type, rng: rng_definition): void;
};
