import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { with_location } from "../04_builders/with_location";
import { with_fx_shockwave } from "../04_builders/with_fx_shockwave";
import { make_explosion_palette } from "../03_helpers/fx/explosion_palette";
import { fx_catalog, type fx_shockwave_definition_type } from "../07_data/fx_catalog";

const ms_per_tick = 1000 / 60;

export type spawn_shockwave_opts_type = {
    x: number;
    y: number;
    tick: number;
    rng?: rng_definition;
    size_min?: number;
    size_max?: number;
    min_thickness?: number;
    max_thickness?: number;
    fill_strength?: number;
    min_transparency?: number;
    max_transparency?: number;
    colors?: [string, string, string];
    duration_ms?: number;
    delay_ms?: number;
};

function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

/** Spawn one shockwave entity from the shockwave FX definition + overrides. */
export function spawn_shockwave(manager: entity_manager_definition, opts: spawn_shockwave_opts_type) {
    const def: fx_shockwave_definition_type = fx_catalog.shockwave;
    const duration_ms = opts.duration_ms ?? def.duration_ms;
    const delay_ms = opts.delay_ms ?? def.delay_ms;
    const duration_ticks = Math.max(1, ms_to_ticks(duration_ms));
    const delay_ticks = ms_to_ticks(delay_ms);

    let colors = opts.colors;
    if (!colors) {
        colors = opts.rng ? make_explosion_palette(opts.rng) : ([...def.colors] as [string, string, string]);
    }

    return pipe(
        manager.spawn(),
        with_location(opts.x, opts.y, 0),
        with_fx_shockwave({
            size_min: opts.size_min ?? def.size_min,
            size_max: opts.size_max ?? def.size_max,
            min_thickness: opts.min_thickness ?? def.min_thickness,
            max_thickness: opts.max_thickness ?? def.max_thickness,
            fill_strength: opts.fill_strength ?? def.fill_strength,
            min_transparency: opts.min_transparency ?? def.min_transparency,
            max_transparency: opts.max_transparency ?? def.max_transparency,
            colors,
            duration_ticks,
            created_at_tick: opts.tick + delay_ticks,
        }),
    );
}
