import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";

export const destroy_entity_command: command_handler_type = {
    execute(manager: entity_manager_definition, _rng, _tick, payload) {
        if (payload?.id !== undefined) {
            manager.destroy(payload.id as number);
        }
    },
};
