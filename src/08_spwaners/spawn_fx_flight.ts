import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_location } from "../04_builders/with_location";
import { with_fx_flight } from "../04_builders/with_fx_flight";

const ms_per_tick = 1000 / 60;

export type spawn_fx_flight_opts_type = {
    from_x: number;
    from_y: number;
    to_x: number;
    to_y: number;
    tick: number;
    color: string;
    size?: number;
    duration_ms?: number;
    delay_ms?: number;
};

function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

export function spawn_fx_flight(manager: entity_manager_definition, opts: spawn_fx_flight_opts_type) {
    const duration_ticks = Math.max(1, ms_to_ticks(opts.duration_ms ?? 420));
    const delay_ticks = ms_to_ticks(opts.delay_ms ?? 0);
    return pipe(
        manager.spawn(),
        with_location(opts.from_x, opts.from_y, 0),
        with_fx_flight({
            from_x: opts.from_x,
            from_y: opts.from_y,
            to_x: opts.to_x,
            to_y: opts.to_y,
            color: opts.color,
            size: opts.size ?? 16,
            duration_ticks,
            created_at_tick: opts.tick + delay_ticks,
        }),
    );
}
