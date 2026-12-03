import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_fx_fire } from "../04_builders/with_fx_fire";
import { fx_catalog, type fx_fire_definition_type } from "../07_data/fx_catalog";
import type { fire_variant_id_type, fx_fire_colors_type } from "../01_types/components/fx_fire_component";
import { prewarm_fire } from "../03_helpers/fx/step_fire";

const ms_per_tick = 1000 / 60;
const prewarm_ticks = 40;

export type spawn_fx_fire_opts_type = {
    x: number;
    y: number;
    tick: number;
    variant?: fire_variant_id_type;
    colors?: fx_fire_colors_type;
    size?: number;
    intensity?: number;
    speed?: number;
    body?: number;
    space?: "world" | "screen";
    duration_ms?: number;
    delay_ms?: number;
    seed?: number;
    label?: string;
};

function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

function mix_seed(x: number, y: number, tick: number, extra: number): number {
    const n =
        (Math.imul(Math.floor(x * 13), 374761393) ^ Math.imul(Math.floor(y * 17), 668265263) ^ Math.imul(tick + 1, 1274126177) ^ extra) >>>
        0;
    return n === 0 ? 1 : n;
}

export function spawn_fx_fire(manager: entity_manager_definition, opts: spawn_fx_fire_opts_type) {
    const def: fx_fire_definition_type = fx_catalog.fire;
    const duration_ms = opts.duration_ms ?? def.duration_ms;
    const delay_ms = opts.delay_ms ?? 0;
    const duration_ticks = duration_ms <= 0 ? 0 : Math.max(1, ms_to_ticks(duration_ms));
    const created_at_tick = opts.tick + ms_to_ticks(delay_ms);
    const seed = opts.seed ?? mix_seed(opts.x, opts.y, opts.tick, 1);

    const entity = pipe(
        manager.spawn(),
        with_location(opts.x, opts.y, 0),
        with_fx_fire({
            variant: opts.variant ?? "campfire",
            size: opts.size ?? def.size,
            intensity: opts.intensity ?? def.intensity,
            speed: opts.speed ?? 1,
            body: opts.body ?? 1,
            space: opts.space ?? "world",
            colors: (opts.colors ?? [...def.colors]) as fx_fire_colors_type,
            duration_ticks,
            created_at_tick,
            seed,
            spawn_acc: 0,
            spawn_index: 0,
            particles: [],
            label: opts.label,
        }),
    );

    const fx = entity.components.fx_fire;
    if (fx) prewarm_fire(fx, prewarm_ticks);
    return entity;
}
