import { sim_config } from "../../../sim_config";

const ms_per_tick = 1000 / 60;

export const cinema_declare_min_ticks = Math.round(700 / ms_per_tick);
export const cinema_chip_step_ticks = Math.round(180 / ms_per_tick);
export const cinema_fade_ticks = Math.round(200 / ms_per_tick);
export const cinema_effect_ticks = Math.round(700 / ms_per_tick);
export const cinema_burst_ticks = Math.round(420 / ms_per_tick);
export const cinema_harvest_ticks = Math.round(400 / ms_per_tick);
export const cinema_mana_drop_ticks = Math.round(220 / ms_per_tick);
export const cinema_turn_end_ticks = Math.round(1000 / ms_per_tick);
export const cinema_explore_room_cards_ticks = Math.round(500 / ms_per_tick);

export function word_step_ticks(): number {
    return Math.max(1, Math.round(sim_config.word_grid.resolve_step_ms / ms_per_tick));
}

export function word_letter_attention_ticks(letter_count: number): number {
    return Math.max(1, letter_count) * word_step_ticks();
}

export function word_reveal_attention_ticks(reveal_count: number): number {
    return Math.max(1, reveal_count) * word_step_ticks();
}

export function declare_attention_ticks(chip_count: number): number {
    return Math.max(cinema_declare_min_ticks, chip_count * cinema_chip_step_ticks) + cinema_fade_ticks;
}

export function effect_attention_ticks(): number {
    return cinema_effect_ticks + cinema_fade_ticks;
}

export function ticks_to_ms(ticks: number): number {
    return ticks * ms_per_tick;
}

export function ms_to_ticks(ms: number): number {
    return Math.max(0, Math.round(ms / ms_per_tick));
}

export function cinema_step_index(started_tick: number, tick: number, step_ticks: number, count: number): number {
    if (count <= 0) return 0;
    return Math.min(count, Math.floor((tick - started_tick) / Math.max(1, step_ticks)) + 1);
}

export function cinema_fade_alpha(age_ticks: number, attention_ticks: number): number {
    const remaining = attention_ticks - age_ticks;
    if (remaining >= cinema_fade_ticks) return 1;
    if (remaining <= 0) return 0;
    return remaining / cinema_fade_ticks;
}
