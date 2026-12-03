import type { event_handler_type } from "./event_handler";
import { palette_from_fill } from "../03_helpers/boardgame/piece_color";
import { spawn_ring_burst } from "../08_spwaners/spawn_ring_burst";
import { spawn_explosion_sprite } from "../08_spwaners/spawn_explosion_sprite";
import { cinema_mana_drop_ticks } from "../03_helpers/dispatch/cinema_timing";

export const mana_chip_spawned_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: cinema_mana_drop_ticks,
    handle(manager, rng, tick, payload) {
        if (!payload) return;
        const x = payload.x;
        const y = payload.y;
        const color = payload.color;
        if (typeof x !== "number" || typeof y !== "number") return;
        if (typeof color !== "string") return;
        spawn_ring_burst(manager, {
            x,
            y,
            tick,
            rng,
            colors: palette_from_fill(color),
        });
        spawn_explosion_sprite(manager, {
            x,
            y,
            rng,
            clip: "burst_mid",
            width: 96,
            height: 96,
        });
    },
};
