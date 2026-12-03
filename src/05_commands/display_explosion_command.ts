import type { command_handler_type } from "./command_handler";
import { spawn_ring_burst } from "../08_spwaners/spawn_ring_burst";
import { spawn_shockwave } from "../08_spwaners/spawn_shockwave";
import { spawn_random_click_float_text } from "../08_spwaners/spawn_float_text";
import { spawn_explosion_sprite } from "../08_spwaners/spawn_explosion_sprite";

/** Intent: spawn ring burst, shockwave, sheet explosion, and float text. */
export const display_explosion_command: command_handler_type = {
    execute(manager, rng, tick, payload) {
        if (!payload) return;

        const x = payload.x;
        const y = payload.y;
        if (typeof x !== "number" || typeof y !== "number") return;

        spawn_ring_burst(manager, { x, y, tick, rng });
        spawn_shockwave(manager, { x, y, tick, rng });
        spawn_explosion_sprite(manager, { x, y, rng });
        spawn_random_click_float_text(manager, { x, y, tick, rng });
    },
};
