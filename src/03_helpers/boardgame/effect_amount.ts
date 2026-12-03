import type { board_game_mana_cost_type, board_game_move_effect_type } from "../../01_types/boardgame/board_game_combat_types";
import type { rng_definition } from "../../02_engine/rng";
import { board_game_mana_colors } from "./mana_colors";

export const power_lock_count = 5;
export const power_lock_step_ms = 1000;
export const power_lock_fade_ms = 200;
export const power_lock_hold_ms = 1400;

export type amount_span_type = {
    min: number;
    max: number;
};

export function amount_span(amount?: number, amount_min?: number, amount_max?: number): amount_span_type {
    const lo = amount_min ?? amount ?? 0;
    const hi = amount_max ?? amount ?? lo;
    return { min: Math.min(lo, hi), max: Math.max(lo, hi) };
}

export function effect_amount_span(effect: board_game_move_effect_type): amount_span_type | null {
    if (
        effect.kind === "damagePlayer" ||
        effect.kind === "healPlayer" ||
        effect.kind === "damageChampion" ||
        effect.kind === "healChampion"
    ) {
        return amount_span(effect.amount, effect.amount_min, effect.amount_max);
    }
    if (effect.kind === "applyStatus") {
        return amount_span(effect.level, effect.level_min, effect.level_max);
    }
    if (effect.kind === "grantMana") {
        return amount_span(effect.amount);
    }
    if (effect.kind === "removeStatusLevels") {
        return amount_span(effect.levels);
    }
    return null;
}

export function span_is_ranged(span: amount_span_type): boolean {
    return span.max > span.min;
}

export function move_has_power_roll(effects: readonly board_game_move_effect_type[]): boolean {
    return effects.some((effect) => {
        const span = effect_amount_span(effect);
        return !!span && span_is_ranged(span);
    });
}

export function amount_from_plus_count(span: amount_span_type, plus_count: number): number {
    if (!span_is_ranged(span)) return span.min;
    const t = Math.max(0, Math.min(power_lock_count, plus_count)) / power_lock_count;
    return span.min + Math.round(t * (span.max - span.min));
}

export function roll_power_locks(rng: rng_definition, count = power_lock_count): boolean[] {
    const locks: boolean[] = [];
    for (let i = 0; i < count; i++) {
        locks.push(rng.generate_int(0, 1) === 1);
    }
    return locks;
}

export function plus_count_of(locks: readonly boolean[]): number {
    return locks.reduce((sum, lock) => sum + (lock ? 1 : 0), 0);
}

export function resolve_effect_value(effect: board_game_move_effect_type, plus_count: number): number | null {
    const span = effect_amount_span(effect);
    if (!span) return null;
    return amount_from_plus_count(span, plus_count);
}

export function format_amount_span(span: amount_span_type): string {
    if (!span_is_ranged(span)) return `${span.min}`;
    return `${span.min}-${span.max}`;
}

export function cost_ring_colors(cost: board_game_mana_cost_type): {
    outer: string;
    inner: string;
    glyph: string;
} {
    const hex: Record<string, string> = {
        red: "#e04545",
        green: "#3cb86a",
        blue: "#3d7eff",
        yellow: "#e6c21a",
        purple: "#a64de6",
        any: "#d8cfc0",
    };
    const used: string[] = [];
    for (const color of board_game_mana_colors) {
        if ((cost[color] ?? 0) > 0) used.push(hex[color]);
    }
    if ((cost.any ?? 0) > 0) used.push(hex.any);
    if (used.length === 0) used.push(hex.any);
    return {
        outer: used[0],
        inner: used[1] ?? shade_hex(used[0], 0.55),
        glyph: used[2] ?? "#f4efe4",
    };
}

function shade_hex(hex: string, factor: number): string {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length !== 6) return hex;
    const ch = (i: number) =>
        Math.max(0, Math.min(255, Math.round(parseInt(raw.slice(i, i + 2), 16) * factor)))
            .toString(16)
            .padStart(2, "0");
    return `#${ch(0)}${ch(2)}${ch(4)}`;
}
