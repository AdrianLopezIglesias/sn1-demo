import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_fx_disc } from "../04_builders/with_fx_disc";

const ms_per_tick = 1000 / 60;

export type spawn_fx_disc_opts_type = {
    x: number;
    y: number;
    tick: number;
    radius?: number;
    fill_color?: string;
    stroke_color?: string;
    stroke_width?: number;
    duration_ms: number;
    fade_out_ms?: number;
    delay_ms?: number;
    icon_asset_id?: string;
};

function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

export function spawn_fx_disc(manager: entity_manager_definition, opts: spawn_fx_disc_opts_type) {
    const duration_ticks = Math.max(1, ms_to_ticks(opts.duration_ms));
    const fade_out_ticks = Math.max(0, ms_to_ticks(opts.fade_out_ms ?? 400));
    const delay_ticks = ms_to_ticks(opts.delay_ms ?? 0);
    return pipe(
        manager.spawn(),
        with_location(opts.x, opts.y, 0),
        with_fx_disc({
            radius: opts.radius ?? 156,
            fill_color: opts.fill_color ?? "#e6c21a",
            stroke_color: opts.stroke_color ?? "#8a6a08",
            stroke_width: opts.stroke_width ?? 10,
            duration_ticks,
            fade_out_ticks,
            created_at_tick: opts.tick + delay_ticks,
            icon_asset_id: opts.icon_asset_id,
        }),
    );
}
