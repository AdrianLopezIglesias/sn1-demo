import type { system_type } from "../02_engine/tick_engine";
import { command_registry } from "../05_commands/command_registry";
import { get_command_queue, get_event_queue, should_hold_commands } from "../03_helpers/dispatch/queue_helpers";
import { record_dispatch, set_dispatch_log_tick } from "../03_helpers/dispatch/dispatch_log";

export const command_system: system_type = {
    update(manager, rng, tick) {
        set_dispatch_log_tick(tick);
        const queue = get_command_queue(manager);
        if (!queue) return;

        if (!queue.immediate) queue.immediate = [];
        while (queue.immediate.length > 0) {
            const cmd = queue.immediate.shift()!;
            record_dispatch({
                tick,
                op: "run",
                channel: "command",
                name: cmd.action,
                kind: "immediate",
                payload: cmd.payload,
            });
            const handler = command_registry[cmd.action];
            if (handler) {
                handler.execute(manager, rng, tick, cmd.payload);
            }
        }

        const events = get_event_queue(manager);
        while (queue.commands.length > 0) {
            if (events && should_hold_commands(events)) break;
            const cmd = queue.commands.shift()!;
            record_dispatch({
                tick,
                op: "run",
                channel: "command",
                name: cmd.action,
                payload: cmd.payload,
            });
            const handler = command_registry[cmd.action];
            if (handler) {
                handler.execute(manager, rng, tick, cmd.payload);
            }
        }
    },
};
