import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";

export const entity_dropped_command: command_handler_type = {
    execute(manager: entity_manager_definition, _rng, _tick, payload) {
        if (!payload) return;

        const target_id = payload.id as number;
        const target = manager.query(["location"]).find((e) => e.id === target_id);

        if (target?.components.location) {
            target.components.location.x.set(payload.x as number);
            target.components.location.y.set(payload.y as number);
        }
    },
};
