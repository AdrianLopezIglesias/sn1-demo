import type { command_handler_type } from "./command_handler";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";
import { check_board_game_winner } from "../03_helpers/boardgame/check_board_game_winner";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type damage_champion_command_type = command_handler_type;

export const damage_champion_command: damage_champion_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        const amount = payload.amount;
        if (typeof amount !== "number" || amount <= 0) return;

        const champ = find_champion(manager, payload.champion_id);
        if (!champ) return;
        champ.life_points = Math.max(0, champ.life_points - amount);

        const events = get_event_queue(manager);
        if (events) {
            enqueue_registered_event(events, {
                type: "champion_damaged",
                payload: {
                    champion_id: champ.champion_id,
                    amount,
                },
            });
            if (champ.life_points <= 0) {
                enqueue_registered_event(events, {
                    type: "champion_killed",
                    payload: { champion_id: champ.champion_id },
                });
            }
        }
        check_board_game_winner(manager);
    },
};
