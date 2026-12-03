import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { entity_type } from "../../01_types/entity";

export interface goal_handler_type {
    execute(manager: entity_manager_definition, unit: entity_type): void;
}
