import type { command_handler_type } from "./command_handler";

export type set_unit_preferred_mana_command_type = command_handler_type;

export const set_unit_preferred_mana_command: set_unit_preferred_mana_command_type = {
    execute(_manager, _rng, _tick, _payload) {
        return;
    },
};
