import type { event_handler_type } from "./event_handler";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";

export const message_prompt_event: event_handler_type = {
    cinema: false,
    kind: "immediate",
    attention_ticks: 0,
    handle(manager, _rng, tick, payload) {
        if (!payload || typeof payload.text !== "string" || !payload.text) {
            return;
        }
        spawn_message_prompt(manager, {
            tick,
            text: payload.text,
            kind: payload.kind === "hit" ? "hit" : payload.kind === "heal" ? "heal" : "banner",
            x: typeof payload.x === "number" ? payload.x : undefined,
            y: typeof payload.y === "number" ? payload.y : undefined,
            color: typeof payload.color === "string" ? payload.color : undefined,
        });
    },
};
