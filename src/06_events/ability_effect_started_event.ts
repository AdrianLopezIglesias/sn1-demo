import type { event_handler_type } from "./event_handler";
import type { ability_cinema_payload_type } from "../01_types/boardgame/cinema_fx_types";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";
import { effect_attention_ticks } from "../03_helpers/dispatch/cinema_timing";

export const ability_effect_started_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: effect_attention_ticks,
    handle(manager, _rng, tick, payload) {
        if (!payload) return;
        const cinema = payload as unknown as ability_cinema_payload_type;
        spawn_message_prompt(manager, {
            tick,
            text: cinema.effect_text,
        });
    },
};
