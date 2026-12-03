import type { event_handler_type } from "./event_handler";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { get_word_grid, get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";
import { word_grid_card_w } from "../03_helpers/wordgrid/word_grid_hud";
import { ms_to_ticks } from "../03_helpers/dispatch/cinema_timing";

const hit_ms = 500;
import { spawn_explosion_sprite } from "../08_spwaners/spawn_explosion_sprite";
import { spawn_ring_burst } from "../08_spwaners/spawn_ring_burst";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";

function player_hit_origin(manager: entity_manager_definition, player_id: string): { x: number; y: number } | null {
    const combat = get_board_game_combat(manager);
    const box = combat?.player_boxes[player_id];
    if (box) {
        return { x: box.x + box.w / 2, y: box.y + box.h / 2 };
    }
    const grid = get_word_grid(manager);
    if (!grid || (player_id !== "p1" && player_id !== "p2")) return null;
    const mine = get_word_grid_champions(manager).filter((e) => e.components.word_grid_champion!.player_id === player_id);
    if (mine.length === 0) return null;
    const x = Math.min(...mine.map((e) => e.components.location?.x.value ?? 0));
    const y = Math.min(...mine.map((e) => e.components.location?.y.value ?? 0));
    return { x: x + word_grid_card_w / 2, y: y - 18 };
}

export const player_damaged_event: event_handler_type = {
    cinema: true,
    kind: "cascade",
    attention_ticks: ms_to_ticks(hit_ms),
    handle(manager, rng, tick, payload) {
        if (!payload || typeof payload.player_id !== "string") return;
        const amount = payload.amount;
        if (typeof amount !== "number") return;
        const origin = player_hit_origin(manager, payload.player_id);
        if (!origin) return;
        spawn_explosion_sprite(manager, {
            x: origin.x,
            y: origin.y,
            rng,
            clip: "burst_large",
            width: 180,
            height: 180,
        });
        spawn_ring_burst(manager, {
            x: origin.x,
            y: origin.y,
            tick,
            rng,
            colors: ["#fff4c2", "#ffb020", "#ff3a1a"],
        });
        spawn_message_prompt(manager, {
            tick,
            text: `-${Math.round(amount)} ${payload.player_id}`,
            kind: "hit",
            x: origin.x,
            y: origin.y - 12,
            duration_ms: hit_ms,
        });
    },
};
