import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { with_location } from "../04_builders/with_location";
import { with_fx_thunder } from "../04_builders/with_fx_thunder";
import { make_explosion_palette } from "../03_helpers/fx/explosion_palette";
import { fx_catalog, type fx_thunder_definition_type } from "../07_data/fx_catalog";

const ms_per_tick = 1000 / 60;

export type spawn_thunder_opts_type = {
    start_x: number;
    start_y: number;
    end_x: number;
    end_y: number;
    tick: number;
    rng: rng_definition;
    linger_ms?: number;
    delay_ms?: number;
    /** When true, bolt stays until input sets released_at_tick. Default false. */
    hold_until_release?: boolean;
    segment_count?: number;
    jitter?: number;
    width?: number;
    min_transparency?: number;
    max_transparency?: number;
    colors?: [string, string, string];
    /** Track end point to this entity's location while alive. */
    follow_entity_id?: number;
};

function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

/** Spawn one lightning bolt from start XY to end XY. */
export function spawn_thunder(manager: entity_manager_definition, opts: spawn_thunder_opts_type) {
    const def: fx_thunder_definition_type = fx_catalog.thunder;
    const linger_ms = opts.linger_ms ?? def.linger_ms;
    const delay_ms = opts.delay_ms ?? 0;
    const delay_ticks = ms_to_ticks(delay_ms);
    const created_at_tick = opts.tick + delay_ticks;
    const hold_until_release = opts.hold_until_release === true;
    const colors = (opts.colors ?? make_explosion_palette(opts.rng)) as [string, string, string];

    return pipe(
        manager.spawn(),
        with_location(opts.start_x, opts.start_y, 0),
        with_fx_thunder({
            start_x: opts.start_x,
            start_y: opts.start_y,
            end_x: opts.end_x,
            end_y: opts.end_y,
            created_at_tick,
            released_at_tick: hold_until_release ? null : created_at_tick,
            linger_ticks: Math.max(1, ms_to_ticks(linger_ms)),
            seed: opts.rng.generate_int(1, 1_000_000_000),
            segment_count: opts.segment_count ?? def.segment_count,
            jitter: opts.jitter ?? def.jitter,
            width: opts.width ?? def.width,
            min_transparency: opts.min_transparency ?? def.min_transparency,
            max_transparency: opts.max_transparency ?? def.max_transparency,
            colors,
            follow_entity_id: opts.follow_entity_id,
        }),
    );
}

const bolt_count = 5;
const offset_min = 100;
const offset_max = 200;

export type spawn_thunder_burst_opts_type = {
    x: number;
    y: number;
    tick: number;
    rng: rng_definition;
    /** When true, bolts stay until mouse release. Default false (auto-fade). */
    hold_until_release?: boolean;
};

/**
 * Composite: several lightning bolts from origin XY to random ends
 * offset by 100..200 world units in random directions.
 */
export function spawn_thunder_burst(manager: entity_manager_definition, opts: spawn_thunder_burst_opts_type) {
    const palette = make_explosion_palette(opts.rng);
    const hold_until_release = opts.hold_until_release === true;
    const spawned = [];

    for (let i = 0; i < bolt_count; i++) {
        const angle = opts.rng.generate(0, Math.PI * 2);
        const dist = opts.rng.generate(offset_min, offset_max);
        const end_x = opts.x + Math.cos(angle) * dist;
        const end_y = opts.y + Math.sin(angle) * dist;

        spawned.push(
            spawn_thunder(manager, {
                start_x: opts.x,
                start_y: opts.y,
                end_x,
                end_y,
                tick: opts.tick,
                rng: opts.rng,
                colors: palette,
                delay_ms: i * 12,
                width: 2.5 + (bolt_count - i) * 0.35,
                jitter: 16 + i * 3,
                hold_until_release,
            }),
        );
    }

    return spawned;
}
