import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_fx_ring } from "../04_builders/with_fx_ring";
import { fx_catalog, type fx_ring_definition_type } from "../07_data/fx_catalog";

const ms_per_tick = 1000 / 60;

export type spawn_fx_ring_opts_type = {
    x: number;
    y: number;
    tick: number;
    size_min?: number;
    size_max?: number;
    min_thickness?: number;
    max_thickness?: number;
    min_transparency?: number;
    max_transparency?: number;
    colors?: [string, string, string];
    duration_ms?: number;
    delay_ms?: number;
};

function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

/** Spawn one ring entity from the ring FX definition + overrides. */
export function spawn_fx_ring(manager: entity_manager_definition, opts: spawn_fx_ring_opts_type) {
    const def: fx_ring_definition_type = fx_catalog.ring;
    const duration_ms = opts.duration_ms ?? def.duration_ms;
    const delay_ms = opts.delay_ms ?? def.delay_ms;
    const duration_ticks = Math.max(1, ms_to_ticks(duration_ms));
    const delay_ticks = ms_to_ticks(delay_ms);

    return pipe(
        manager.spawn(),
        with_location(opts.x, opts.y, 0),
        with_fx_ring({
            size_min: opts.size_min ?? def.size_min,
            size_max: opts.size_max ?? def.size_max,
            min_thickness: opts.min_thickness ?? def.min_thickness,
            max_thickness: opts.max_thickness ?? def.max_thickness,
            min_transparency: opts.min_transparency ?? def.min_transparency,
            max_transparency: opts.max_transparency ?? def.max_transparency,
            colors: (opts.colors ?? [...def.colors]) as [string, string, string],
            duration_ticks,
            created_at_tick: opts.tick + delay_ticks,
        }),
    );
}
