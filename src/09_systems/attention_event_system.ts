import type { system_type } from "../02_engine/tick_engine";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";

export const attention_event_system: system_type = {
    update(manager, _rng, tick) {
        const queue = get_event_queue(manager);
        if (!queue?.active_event) return;
        const active = queue.active_event;
        if (tick - active.started_tick >= active.attention_ticks) {
            queue.active_event = null;
        }
    },
};
