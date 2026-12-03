import type { event_handler_type } from "./event_handler";

export const champion_killed_event: event_handler_type = {
    kind: "cascade",
    attention_ticks: 0,
    handle() {},
};
