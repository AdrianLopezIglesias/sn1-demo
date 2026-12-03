import type { command_handler_type } from "./command_handler";
import { spawn_thunder_burst } from "../08_spwaners/spawn_thunder";

/** Intent: spawn a multi-bolt lightning burst from a world point. */
export const display_thunder_command: command_handler_type = {
    execute(manager, rng, tick, payload) {
        if (!payload) return;

        const x = payload.x;
        const y = payload.y;
        if (typeof x !== "number" || typeof y !== "number") return;

        const hold_until_release = payload.hold_until_release !== false;

        spawn_thunder_burst(manager, {
            x,
            y,
            tick,
            rng,
            hold_until_release,
        });
    },
};
