import type { command_handler_type } from "./command_handler";
import { get_word_grid } from "../03_helpers/wordgrid/get_word_grid";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type present_word_reveal_command_type = command_handler_type;

export const present_word_reveal_command: present_word_reveal_command_type = {
    execute(manager) {
        const grid = get_word_grid(manager);
        const resolve = grid?.resolve;
        const events = get_event_queue(manager);
        if (!grid || !resolve || !events) return;
        enqueue_registered_event(events, {
            type: "word_reveal_started",
            payload: {
                champion_id: resolve.champion_id,
                champion_name: resolve.champion_name,
                word: resolve.word,
                next_player_id: resolve.next_player_id,
                letters: resolve.letters,
                reveals: resolve.reveals,
            },
        });
    },
};
