import type { event_handler_type } from "./event_handler";
import { word_reveal_attention_ticks } from "../03_helpers/dispatch/cinema_timing";

export const word_reveal_started_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: (payload) => {
        const reveals = payload?.reveals;
        return word_reveal_attention_ticks(Array.isArray(reveals) ? reveals.length : 1);
    },
    handle() {},
};
