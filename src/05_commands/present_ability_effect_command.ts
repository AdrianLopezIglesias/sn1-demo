import type { command_handler_type } from "./command_handler";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type present_ability_effect_command_type = command_handler_type;

export const present_ability_effect_command: present_ability_effect_command_type = {
    execute(manager, _rng, _tick, payload) {
        const events = get_event_queue(manager);
        if (!events || !payload) return;
        enqueue_registered_event(events, {
            type: "ability_effect_started",
            payload,
        });
    },
};
