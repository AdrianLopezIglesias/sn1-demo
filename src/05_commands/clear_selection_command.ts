import type { command_handler_type } from "./command_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";

export const clear_selection_command: command_handler_type = {
    execute(manager: entity_manager_definition, _rng: rng_definition, _tick: number, _payload?: Record<string, unknown>) {
        const locals = manager.query(["player", "keyboard_input", "player_selection"]);
        if (locals.length > 0) {
            locals[0].components.player_selection!.selected_entities = [];
        }
    },
};
