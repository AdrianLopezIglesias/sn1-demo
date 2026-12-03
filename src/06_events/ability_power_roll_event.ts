import type { event_handler_type } from "./event_handler";
import type { ability_power_roll_payload_type } from "../01_types/boardgame/cinema_fx_types";
import { cinema_stage_center } from "../03_helpers/dispatch/cinema_stage";
import { spawn_fx_power_lock, power_lock_duration_ms } from "../08_spwaners/spawn_fx_power_lock";
import { spawn_fx_ring } from "../08_spwaners/spawn_fx_ring";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";
import { ms_to_ticks } from "../03_helpers/dispatch/cinema_timing";
import { power_lock_count, power_lock_fade_ms, power_lock_step_ms } from "../03_helpers/boardgame/effect_amount";

export const ability_power_roll_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: (payload) => {
        const locks = (payload as ability_power_roll_payload_type | undefined)?.locks;
        return ms_to_ticks(power_lock_duration_ms(locks?.length ?? power_lock_count));
    },
    handle(manager, _rng, tick, payload) {
        if (!payload) return;
        const roll = payload as unknown as ability_power_roll_payload_type;
        const stage = cinema_stage_center(manager);
        spawn_fx_power_lock(manager, {
            x: stage.x,
            y: stage.y,
            tick,
            locks: roll.locks,
            outer_color: roll.outer_color,
            inner_color: roll.inner_color,
            glyph_color: roll.glyph_color,
        });
        const needle_y = stage.y + 168;
        for (let i = 0; i < roll.locks.length; i++) {
            const delay_ms = power_lock_fade_ms + (i + 1) * power_lock_step_ms;
            const ripple = roll.locks[i] ? roll.outer_color : roll.inner_color;
            spawn_fx_ring(manager, {
                x: stage.x,
                y: needle_y,
                tick,
                delay_ms,
                duration_ms: 520,
                size_min: 10,
                size_max: 110,
                min_thickness: 16,
                max_thickness: 3,
                min_transparency: 0.05,
                max_transparency: 0.95,
                colors: [ripple, ripple, "#f4efe4"],
            });
        }
        spawn_message_prompt(manager, {
            tick,
            text: roll.rolled_label,
            x: stage.x,
            y: stage.y - 210,
            duration_ms: 1600,
            delay_ms: power_lock_fade_ms + (roll.locks.length || power_lock_count) * power_lock_step_ms,
        });
    },
};
