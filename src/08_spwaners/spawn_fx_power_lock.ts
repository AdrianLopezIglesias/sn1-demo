import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_fx_power_lock } from "../04_builders/with_fx_power_lock";
import { ms_to_ticks } from "../03_helpers/dispatch/cinema_timing";
import { power_lock_count, power_lock_fade_ms, power_lock_hold_ms, power_lock_step_ms } from "../03_helpers/boardgame/effect_amount";

export type spawn_fx_power_lock_opts_type = {
    x: number;
    y: number;
    tick: number;
    locks: boolean[];
    outer_color: string;
    inner_color: string;
    glyph_color: string;
};

export function power_lock_duration_ms(lock_count = power_lock_count): number {
    return power_lock_fade_ms + lock_count * power_lock_step_ms + power_lock_hold_ms + power_lock_fade_ms;
}

export function spawn_fx_power_lock(manager: entity_manager_definition, opts: spawn_fx_power_lock_opts_type) {
    const duration_ms = power_lock_duration_ms(opts.locks.length);
    return pipe(
        manager.spawn(),
        with_location(opts.x, opts.y, 0),
        with_fx_power_lock({
            created_at_tick: opts.tick,
            duration_ticks: Math.max(1, ms_to_ticks(duration_ms)),
            fade_in_ticks: Math.max(1, ms_to_ticks(power_lock_fade_ms)),
            fade_out_ticks: Math.max(1, ms_to_ticks(power_lock_fade_ms)),
            lock_step_ticks: Math.max(1, ms_to_ticks(power_lock_step_ms)),
            locks: [...opts.locks],
            outer_color: opts.outer_color,
            inner_color: opts.inner_color,
            glyph_color: opts.glyph_color,
            outer_radius: 168,
            inner_radius: 108,
        }),
    );
}
