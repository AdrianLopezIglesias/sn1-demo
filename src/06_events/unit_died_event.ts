import type { event_handler_type } from "./event_handler";
import { spawn_ring_burst } from "../08_spwaners/spawn_ring_burst";
import { spawn_shockwave } from "../08_spwaners/spawn_shockwave";
import { spawn_thunder_burst } from "../08_spwaners/spawn_thunder";
import { spawn_explosion_sprite } from "../08_spwaners/spawn_explosion_sprite";

/**
 * unit_died payload (payload-only; entity may already be destroyed):
 * - entity_id: number
 * - team_id?: string
 * - x?: number
 * - y?: number
 */
export const unit_died_event: event_handler_type = {
    kind: "immediate",
    attention_ticks: 0,
    handle(manager, rng, tick, payload) {
        if (!payload) return;

        const x = payload.x;
        const y = payload.y;
        if (typeof x !== "number" || typeof y !== "number") return;

        spawn_ring_burst(manager, { x, y, tick, rng });
        spawn_shockwave(manager, { x, y, tick, rng });
        spawn_explosion_sprite(manager, { x, y, rng, clip: "burst_large" });
        spawn_thunder_burst(manager, {
            x,
            y,
            tick,
            rng,
            hold_until_release: false,
        });
    },
};
