import type { event_handler_type } from "./event_handler";
import type { ability_cinema_payload_type } from "../01_types/boardgame/cinema_fx_types";
import { find_view_by_name } from "../03_helpers/view/view_helpers";
import { cinema_caster_origin, cinema_stage_left } from "../03_helpers/dispatch/cinema_stage";
import {
    cinema_burst_ticks,
    cinema_chip_step_ticks,
    cinema_fade_ticks,
    declare_attention_ticks,
    ticks_to_ms,
} from "../03_helpers/dispatch/cinema_timing";
import { spawn_fx_disc } from "../08_spwaners/spawn_fx_disc";
import { spawn_fx_flight } from "../08_spwaners/spawn_fx_flight";
import { spawn_fx_ring } from "../08_spwaners/spawn_fx_ring";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";
import { board_game_mana_hex } from "../03_helpers/boardgame/mana_colors";
import { palette_from_fill } from "../03_helpers/boardgame/piece_color";
import { champion_portrait_asset_id } from "../03_helpers/boardgame/champion_portraits";

export const ability_cast_started_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: (payload) => {
        const chips = (payload as ability_cinema_payload_type | undefined)?.spent_chips;
        return declare_attention_ticks(Array.isArray(chips) ? chips.length : 0);
    },
    handle(manager, _rng, tick, payload) {
        const main = find_view_by_name(manager, "main");
        if (main?.components.view) {
            main.components.view.active = false;
        }
        if (!payload) return;
        const cinema = payload as unknown as ability_cinema_payload_type;
        const chips = cinema.spent_chips ?? [];
        const stage = cinema_stage_left(manager);
        const origin = cinema_caster_origin(manager, cinema.caster_champion_id);
        const duration_ms = ticks_to_ms(declare_attention_ticks(chips.length));
        spawn_fx_disc(manager, {
            x: stage.x,
            y: stage.y,
            tick,
            duration_ms,
            fade_out_ms: ticks_to_ms(cinema_fade_ticks),
            fill_color: "#1c1814",
            stroke_color: "#d8cfc0",
            icon_asset_id: champion_portrait_asset_id(cinema.caster_champion_id, cinema.caster_name),
        });
        spawn_message_prompt(manager, {
            tick,
            text: `${cinema.caster_name} ${cinema.move_name}`,
        });
        const burst_ms = ticks_to_ms(cinema_burst_ticks);
        const step_ms = ticks_to_ms(cinema_chip_step_ticks);
        chips.forEach((color, index) => {
            const hex = board_game_mana_hex[color] ?? "#ffffff";
            const delay_ms = index * step_ms;
            spawn_fx_ring(manager, {
                x: origin.x,
                y: origin.y,
                tick,
                delay_ms,
                duration_ms: burst_ms,
                colors: palette_from_fill(hex),
            });
            spawn_fx_flight(manager, {
                from_x: origin.x,
                from_y: origin.y,
                to_x: stage.x + (index - 2) * 34,
                to_y: stage.y + (index % 3) * 16,
                tick,
                color: hex,
                delay_ms,
                duration_ms: burst_ms + 130,
            });
        });
    },
};
