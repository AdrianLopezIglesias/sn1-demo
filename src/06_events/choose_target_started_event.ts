import type { event_handler_type } from "./event_handler";
import type { choose_target_payload_type } from "../01_types/boardgame/cinema_fx_types";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";

export const choose_target_started_event: event_handler_type = {
    cinema: false,
    kind: "immediate",
    attention_ticks: 0,
    handle(manager, _rng, tick, payload) {
        if (!payload) return;
        const cinema = payload as unknown as choose_target_payload_type;
        spawn_message_prompt(manager, {
            tick,
            text: cinema.prompt_text || "Choose a Champion",
        });
    },
};
