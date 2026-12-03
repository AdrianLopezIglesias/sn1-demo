import type { command_handler_type } from "./command_handler";
import { get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { check_board_game_winner } from "../03_helpers/boardgame/check_board_game_winner";
import { get_word_grid } from "../03_helpers/wordgrid/get_word_grid";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type damage_player_command_type = command_handler_type;

export const damage_player_command: damage_player_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.player_id !== "string") return;
        const amount = payload.amount;
        if (typeof amount !== "number" || amount <= 0) return;
        const player_id = payload.player_id;

        const combat = get_board_game_combat(manager);
        if (combat) {
            const before = combat.player_life[player_id] ?? 0;
            combat.player_life[player_id] = Math.max(0, before - amount);
            combat.status_text = `-${amount} ${player_id} life`;
            check_board_game_winner(manager);
        }

        const grid = get_word_grid(manager);
        if (grid && (player_id === "p1" || player_id === "p2")) {
            grid.life_points[player_id] = Math.max(0, grid.life_points[player_id] - amount);
            if (grid.life_points.p1 <= 0) grid.winner = "p2";
            else if (grid.life_points.p2 <= 0) grid.winner = "p1";
        }

        const events = get_event_queue(manager);
        if (!events) return;
        enqueue_registered_event(events, {
            type: "player_damaged",
            payload: { player_id, amount },
        });
        const life = combat?.player_life[player_id] ?? grid?.life_points[player_id as "p1" | "p2"];
        if (life === 0) {
            enqueue_registered_event(events, {
                type: "player_defeated",
                payload: { player_id },
            });
        }
    },
};
