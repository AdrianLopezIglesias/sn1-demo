import type { event_handler_type } from "./event_handler";
import type { ability_power_roll_payload_type } from "../01_types/boardgame/cinema_fx_types";
import { enqueue_move_applies } from "../03_helpers/boardgame/enqueue_move_effects";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";

export const ability_power_resolved_event: event_handler_type = {
    cinema: false,
    kind: "cascade",
    attention_ticks: 12,
    handle(manager, _rng, _tick, payload) {
        if (!payload) return;
        const roll = payload as unknown as ability_power_roll_payload_type;
        const queue = get_command_queue(manager);
        if (!queue) return;
        enqueue_move_applies(queue, roll.applies);
        if (roll.cinema && !roll.cinema.is_damage) {
            enqueue_command(queue, {
                action: "present_ability_effect",
                payload: roll.cinema,
            });
        }
    },
};
