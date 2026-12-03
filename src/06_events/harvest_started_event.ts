import type { event_handler_type } from "./event_handler";
import { palette_from_fill } from "../03_helpers/boardgame/piece_color";
import { spawn_seismic_wave } from "../08_spwaners/spawn_seismic_wave";
import { spawn_thunder } from "../08_spwaners/spawn_thunder";
import { cinema_harvest_ticks } from "../03_helpers/dispatch/cinema_timing";

function as_triple(value: unknown): [string, string, string] | null {
    if (!Array.isArray(value) || value.length < 3) return null;
    if (value.some((item) => typeof item !== "string")) return null;
    return [value[0], value[1], value[2]];
}

export const harvest_started_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: cinema_harvest_ticks,
    handle(manager, rng, tick, payload) {
        if (!payload) return;
        const from_x = payload.from_x;
        const from_y = payload.from_y;
        const to_x = payload.to_x;
        const to_y = payload.to_y;
        const piece_id = payload.piece_id;
        if (typeof from_x !== "number" || typeof from_y !== "number") return;
        if (typeof to_x !== "number" || typeof to_y !== "number") return;
        if (typeof piece_id !== "number") return;
        const colors = as_triple(payload.colors) ?? palette_from_fill("#ffffff");
        const white: [string, string, string] = ["#ffffff", "#f0f0f0", "#c8c8c8"];
        const black: [string, string, string] = ["#2a2a2a", "#111111", "#000000"];
        spawn_seismic_wave(manager, {
            x: to_x,
            y: to_y,
            tick,
            colors,
        });
        const bolts: {
            colors: [string, string, string];
            delay_ms: number;
            jitter: number;
            width: number;
        }[] = [
            { colors, delay_ms: 0, jitter: 22, width: 2.8 },
            { colors, delay_ms: 24, jitter: 26, width: 2.4 },
            { colors, delay_ms: 48, jitter: 24, width: 2.2 },
            { colors: white, delay_ms: 32, jitter: 20, width: 2.3 },
            { colors: black, delay_ms: 56, jitter: 22, width: 2.4 },
        ];
        for (const bolt of bolts) {
            spawn_thunder(manager, {
                start_x: from_x,
                start_y: from_y,
                end_x: to_x,
                end_y: to_y,
                tick,
                rng,
                colors: bolt.colors,
                linger_ms: 1000,
                follow_entity_id: piece_id,
                delay_ms: bolt.delay_ms,
                segment_count: 12,
                jitter: bolt.jitter,
                width: bolt.width,
            });
        }
    },
};
