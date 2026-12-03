import type { event_handler_type } from "./event_handler";
import type { word_resolve_cinema_payload_type } from "../01_types/boardgame/cinema_fx_types";
import type { mana_color_type } from "../01_types/wordgrid/word_grid_types";
import { get_word_grid, get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";
import { cell_rect } from "../03_helpers/wordgrid/word_grid_geometry";
import { mana_pip_center } from "../03_helpers/wordgrid/word_grid_hud";
import { mana_ring_palette, mana_color_hex } from "../03_helpers/wordgrid/mana_colors";
import { cinema_burst_ticks, ticks_to_ms, word_letter_attention_ticks, word_step_ticks } from "../03_helpers/dispatch/cinema_timing";
import { spawn_fx_ring } from "../08_spwaners/spawn_fx_ring";
import { spawn_fx_flight } from "../08_spwaners/spawn_fx_flight";

export const word_resolve_started_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: (payload) => {
        const letters = payload?.letters;
        return word_letter_attention_ticks(Array.isArray(letters) ? letters.length : 1);
    },
    handle(manager, _rng, tick, payload) {
        if (!payload) return;
        const cinema = payload as unknown as word_resolve_cinema_payload_type;
        const grid = get_word_grid(manager);
        if (!grid || !cinema.letters) return;
        const champ_ent = get_word_grid_champions(manager).find((e) => e.components.word_grid_champion!.champion_id === cinema.champion_id);
        const loc = champ_ent?.components.location;
        const step_ms = ticks_to_ms(word_step_ticks());
        const burst_ms = ticks_to_ms(cinema_burst_ticks);
        for (let i = 0; i < cinema.letters.length; i++) {
            const letter = cinema.letters[i];
            const color = letter.color as mana_color_type;
            const rect = cell_rect(grid, letter.row, letter.col);
            const from = { x: rect.x + rect.w / 2, y: rect.y + rect.h / 2 };
            const delay_ms = i * step_ms;
            spawn_fx_ring(manager, {
                x: from.x,
                y: from.y,
                tick,
                delay_ms,
                duration_ms: 480,
                colors: mana_ring_palette(color),
            });
            if (!loc) continue;
            const to = mana_pip_center(loc.x.value, loc.y.value, color);
            spawn_fx_flight(manager, {
                from_x: from.x,
                from_y: from.y,
                to_x: to.x,
                to_y: to.y,
                tick,
                color: mana_color_hex[color],
                delay_ms,
                duration_ms: burst_ms,
            });
            spawn_fx_flight(manager, {
                from_x: to.x,
                from_y: to.y - 34,
                to_x: to.x,
                to_y: to.y,
                tick,
                color: mana_color_hex[color],
                delay_ms,
                duration_ms: burst_ms,
            });
        }
    },
};
