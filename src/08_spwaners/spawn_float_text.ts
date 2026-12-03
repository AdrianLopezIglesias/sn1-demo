import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { with_location } from "../04_builders/with_location";
import { with_fx_float_text } from "../04_builders/with_fx_float_text";
import { fx_catalog, type fx_float_text_definition_type } from "../07_data/fx_catalog";

const ms_per_tick = 1000 / 60;

const click_text_pool = [
    "BAM!",
    "POW!",
    "CRIT!",
    "Oof",
    "Nice",
    "Boom",
    "+12",
    "+25",
    "+48",
    "999",
    "Whiff",
    "Splat",
    "Zap",
    "Thump",
    "Yeah!",
] as const;

const click_color_pool = ["#ffe566", "#ffffff", "#ff6b6b", "#7CFFB2", "#7ec8ff", "#ff9f43", "#f368e0"] as const;

export type spawn_float_text_opts_type = {
    x: number;
    y: number;
    tick: number;
    text: string;
    color?: string;
    font_size?: number;
    duration_ms?: number;
    fade_in_ms?: number;
    fade_out_ms?: number;
    rise_ms?: number;
    rise_distance?: number;
    delay_ms?: number;
    overlay?: boolean;
};

function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

/** Spawn one floating combat text entity. */
export function spawn_float_text(manager: entity_manager_definition, opts: spawn_float_text_opts_type) {
    const def: fx_float_text_definition_type = fx_catalog.float_text;
    const duration_ms = opts.duration_ms ?? def.duration_ms;
    const fade_in_ms = opts.fade_in_ms ?? def.fade_in_ms;
    const fade_out_ms = opts.fade_out_ms ?? def.fade_out_ms;
    const rise_ms = opts.rise_ms ?? def.rise_ms;
    const delay_ms = opts.delay_ms ?? def.delay_ms;

    return pipe(
        manager.spawn(),
        with_location(opts.x, opts.y, 0),
        with_fx_float_text({
            text: opts.text,
            color: opts.color ?? def.color,
            font_size: opts.font_size ?? def.font_size,
            duration_ticks: Math.max(1, ms_to_ticks(duration_ms)),
            fade_in_ticks: Math.max(0, ms_to_ticks(fade_in_ms)),
            fade_out_ticks: Math.max(0, ms_to_ticks(fade_out_ms)),
            rise_ticks: Math.max(1, ms_to_ticks(rise_ms)),
            rise_distance: opts.rise_distance ?? def.rise_distance,
            created_at_tick: opts.tick + ms_to_ticks(delay_ms),
            overlay: opts.overlay === true,
        }),
    );
}

/** Demo helper: random combat-ish line for void click. */
export function spawn_random_click_float_text(
    manager: entity_manager_definition,
    opts: { x: number; y: number; tick: number; rng: rng_definition },
) {
    const text = click_text_pool[opts.rng.generate_int(0, click_text_pool.length - 1)];
    const color = click_color_pool[opts.rng.generate_int(0, click_color_pool.length - 1)];
    const font_size = 18 + opts.rng.generate_int(0, 14);
    const rise_distance = 40 + opts.rng.generate_int(0, 40);

    return spawn_float_text(manager, {
        x: opts.x + opts.rng.generate(-12, 12),
        y: opts.y + opts.rng.generate(-8, 8),
        tick: opts.tick,
        text,
        color,
        font_size,
        rise_distance,
        duration_ms: 750 + opts.rng.generate_int(0, 400),
        fade_in_ms: 50 + opts.rng.generate_int(0, 60),
        fade_out_ms: 200 + opts.rng.generate_int(0, 160),
        rise_ms: 550 + opts.rng.generate_int(0, 250),
    });
}
