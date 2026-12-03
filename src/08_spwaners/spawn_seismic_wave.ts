import type { entity_manager_definition } from "../02_engine/entity_manager";
import { spawn_fx_ring } from "./spawn_fx_ring";

export type spawn_seismic_wave_opts_type = {
    x: number;
    y: number;
    tick: number;
    colors: [string, string, string];
};

/** Soft water-like ripple: one thin, slow, large ring. */
export function spawn_seismic_wave(manager: entity_manager_definition, opts: spawn_seismic_wave_opts_type) {
    return spawn_fx_ring(manager, {
        x: opts.x,
        y: opts.y,
        tick: opts.tick,
        size_min: 18,
        size_max: 220,
        min_thickness: 14,
        max_thickness: 5,
        min_transparency: 0.15,
        max_transparency: 1,
        colors: opts.colors,
        duration_ms: 900,
        delay_ms: 0,
    });
}
