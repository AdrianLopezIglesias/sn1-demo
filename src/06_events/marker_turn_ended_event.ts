import type { event_handler_type } from "./event_handler";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";
import { cinema_turn_end_ticks } from "../03_helpers/dispatch/cinema_timing";

export const marker_turn_ended_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: cinema_turn_end_ticks,
    handle(manager, _rng, tick, payload) {
        const name = payload && typeof payload.champion_name === "string" ? payload.champion_name : "";
        spawn_message_prompt(manager, {
            tick,
            text: name ? `${name} turn end` : "Turn end",
        });
    },
};
