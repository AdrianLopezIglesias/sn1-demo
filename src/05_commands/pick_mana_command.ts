import type { command_handler_type } from "./command_handler";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";
import { is_champion_mana_full } from "../03_helpers/boardgame/mana_cost";
import { enqueue_command, get_command_queue, get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type pick_mana_command_type = command_handler_type;

export const pick_mana_command: pick_mana_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const champion_id = payload.champion_id;
        const mana_color = payload.mana_color;
        const piece_id = payload.piece_id;
        if (typeof champion_id !== "string") return;
        if (typeof mana_color !== "string") return;

        const champ = find_champion(manager, champion_id);
        if (!champ || champ.life_points <= 0) return;
        if (is_champion_mana_full(champ.mana)) return;

        champ.mana[mana_color as board_game_mana_color_type] += 1;

        const commands = get_command_queue(manager);
        if (commands && typeof piece_id === "number") {
            enqueue_command(commands, {
                action: "destroy_entity",
                payload: { id: piece_id },
            });
        }

        const events = get_event_queue(manager);
        if (!events) return;
        enqueue_registered_event(events, {
            type: "mana_picked",
            payload: {
                champion_id,
                mana_color,
                piece_id,
            },
        });
    },
};
