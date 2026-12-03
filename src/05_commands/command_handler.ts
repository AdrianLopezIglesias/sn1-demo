import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";

export interface command_handler_type {
    execute(manager: entity_manager_definition, rng: rng_definition, tick: number, payload?: Record<string, unknown>): void;
}
