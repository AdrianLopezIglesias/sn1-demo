import type { command_handler_type } from "./command_handler";
import { try_board_game_cast } from "../03_helpers/boardgame/try_board_game_cast";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export const try_board_game_cast_command: command_handler_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.move_id !== "string") return;
        const choose_target = try_board_game_cast(manager, rng, payload.champion_id, payload.move_id);
        if (!choose_target) return;
        const events = get_event_queue(manager);
        if (!events) return;
        enqueue_registered_event(events, {
            type: "choose_target_started",
            payload: choose_target,
        });
    },
};
