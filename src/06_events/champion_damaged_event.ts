import type { event_handler_type } from "./event_handler";
import { find_champion_entity } from "../03_helpers/boardgame/get_board_game_combat";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";
import { spawn_explosion_sprite } from "../08_spwaners/spawn_explosion_sprite";
import { spawn_ring_burst } from "../08_spwaners/spawn_ring_burst";
import { ms_to_ticks } from "../03_helpers/dispatch/cinema_timing";

const hit_ms = 500;

export const champion_damaged_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: ms_to_ticks(hit_ms),
    handle(manager, rng, tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        const amount = payload.amount;
        if (typeof amount !== "number") return;
        const ent = find_champion_entity(manager, payload.champion_id);
        const section = ent?.components.board_game_section;
        const champ = ent?.components.board_game_champion;
        const x = section && "center" in section ? section.center.x : undefined;
        const y = section && "center" in section ? section.center.y : undefined;
        const name = champ?.name ?? payload.champion_id;
        if (x != null && y != null) {
            spawn_explosion_sprite(manager, {
                x,
                y,
                rng,
                clip: "burst_large",
                width: 180,
                height: 180,
            });
            spawn_ring_burst(manager, {
                x,
                y,
                tick,
                rng,
                colors: ["#fff4c2", "#ffb020", "#ff3a1a"],
            });
        }
        spawn_message_prompt(manager, {
            tick,
            text: `-${Math.round(amount)} ${name}`,
            kind: "hit",
            x,
            y,
            duration_ms: hit_ms,
        });
    },
};
