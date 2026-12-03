import type { system_type } from "../02_engine/tick_engine";
import type { game_event_type } from "../01_types/components/event_queue_component";
import { dispatch_event } from "../03_helpers/dispatch/dispatch_event";
import { resolve_event_lock } from "../06_events/event_registry";
import { event_kind, get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { record_dispatch, set_dispatch_log_tick } from "../03_helpers/dispatch/dispatch_log";

export const event_system: system_type = {
    update(manager, rng, tick) {
        set_dispatch_log_tick(tick);
        const queue = get_event_queue(manager);
        if (!queue) return;

        const pending = queue.events;
        queue.events = [];
        const cascades: game_event_type[] = [];
        for (const event of pending) {
            if (event_kind(event) === "immediate") {
                record_dispatch({
                    tick,
                    op: "run",
                    channel: "event",
                    name: event.type,
                    kind: "immediate",
                    attention_ticks: event.attention_ticks ?? 0,
                    payload: event.payload,
                });
                dispatch_event(manager, rng, tick, event);
            } else {
                cascades.push(event);
            }
        }
        queue.events = [...queue.events, ...cascades];

        if (queue.active_event) return;
        if (queue.events.length === 0) return;
        if (event_kind(queue.events[0]) !== "cascade") return;

        const next = queue.events.shift()!;
        record_dispatch({
            tick,
            op: "run",
            channel: "event",
            name: next.type,
            kind: event_kind(next),
            attention_ticks: next.attention_ticks ?? 0,
            payload: next.payload,
        });
        dispatch_event(manager, rng, tick, next);
        const lock = resolve_event_lock(next.type, next.payload);
        const attention_ticks = lock.attention_ticks;
        if (attention_ticks > 0) {
            queue.active_event = {
                type: next.type,
                payload: next.payload,
                started_tick: tick,
                attention_ticks,
            };
        }
    },
};
