import type { command_handler_type } from "./command_handler";
import { get_word_grid } from "../03_helpers/wordgrid/get_word_grid";
import { enqueue_command, get_command_queue, get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type start_word_resolve_cinema_command_type = command_handler_type;

export const start_word_resolve_cinema_command: start_word_resolve_cinema_command_type = {
    execute(manager) {
        const grid = get_word_grid(manager);
        const resolve = grid?.resolve;
        const events = get_event_queue(manager);
        const commands = get_command_queue(manager);
        if (!grid || !resolve || resolve.cinema_started || !events || !commands) {
            return;
        }
        resolve.cinema_started = true;
        enqueue_registered_event(events, {
            type: "word_resolve_started",
            payload: {
                champion_id: resolve.champion_id,
                champion_name: resolve.champion_name,
                word: resolve.word,
                next_player_id: resolve.next_player_id,
                letters: resolve.letters,
                reveals: resolve.reveals,
            },
        });
        enqueue_command(commands, { action: "apply_word_resolve_letters" });
        enqueue_command(commands, { action: "present_word_reveal" });
        enqueue_command(commands, { action: "finish_word_resolve" });
    },
};
