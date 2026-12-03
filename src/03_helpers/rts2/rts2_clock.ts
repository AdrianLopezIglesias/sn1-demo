import { sim_config } from "../../../sim_config";

export const rts2_ticks_per_second = 60;

export function rts2_ticks_per_hour(): number {
    const sec = sim_config.rts2.cycle_seconds ?? 10;
    return Math.max(1, Math.round(sec * rts2_ticks_per_second));
}

export function rts2_clock(tick: number): {
    cycle: number;
    hour: number;
    minute: number;
    progress: number;
} {
    const hour_ticks = rts2_ticks_per_hour();
    const cycle = Math.floor(Math.max(0, tick) / hour_ticks);
    const into = Math.max(0, tick) % hour_ticks;
    return {
        cycle,
        hour: cycle % 24,
        minute: Math.floor((into / hour_ticks) * 60),
        progress: into / hour_ticks,
    };
}

// Whole cycles a worker has lived at this tick, counted from her birth tick.
export function rts2_cycles_lived(born_tick: number, tick: number): number {
    return Math.max(0, Math.floor((tick - born_tick) / rts2_ticks_per_hour()));
}

export function is_rts2_cycle_tick(tick: number): boolean {
    const hour_ticks = rts2_ticks_per_hour();
    return tick > 0 && tick % hour_ticks === 0;
}

export function is_rts2_upkeep_tick(tick: number, period_hours: number): boolean {
    if (!is_rts2_cycle_tick(tick)) return false;
    const hours = Math.max(1, Math.round(period_hours));
    return rts2_clock(tick).cycle % hours === 0;
}

export function rts2_hours_to_ticks(hours: number): number {
    return Math.max(1, Math.round(Math.max(0, hours) * rts2_ticks_per_hour()));
}

export function format_rts2_hours(hours: number): string {
    const n = Math.round(hours * 10) / 10;
    return n === 1 ? "1 hour" : `${n} hours`;
}

// How far along the wait for an upkeep's next charge is, from 0 to 1.
// The charge lands when this wraps back to 0.
export function rts2_upkeep_progress(tick: number, period_hours: number): number {
    const period_ticks = Math.max(1, Math.round(period_hours)) * rts2_ticks_per_hour();
    return (Math.max(0, tick) % period_ticks) / period_ticks;
}
