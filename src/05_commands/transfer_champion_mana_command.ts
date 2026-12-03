import type { command_handler_type } from "./command_handler";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { champions_on_same_section, find_champion, get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { get_match_flow, spend_action_point } from "../03_helpers/boardgame/match_flow";
import { board_game_mana_colors } from "../03_helpers/boardgame/mana_colors";
import { board_game_mana_held, champion_mana_cap } from "../03_helpers/boardgame/mana_cost";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type transfer_champion_mana_command_type = command_handler_type;

function is_mana_color(value: string): value is board_game_mana_color_type {
    return (board_game_mana_colors as readonly string[]).includes(value);
}

export const transfer_champion_mana_command: transfer_champion_mana_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.from_champion_id !== "string") return;
        if (typeof payload.to_champion_id !== "string") return;
        if (typeof payload.color !== "string" || !is_mana_color(payload.color)) {
            return;
        }

        const flow = get_match_flow(manager);
        const combat = get_board_game_combat(manager);
        const from = find_champion(manager, payload.from_champion_id);
        const to = find_champion(manager, payload.to_champion_id);
        if (!flow || !combat || !from || !to) return;
        if (from.life_points <= 0 || to.life_points <= 0) return;
        if (flow.phase_id !== "main") return;
        if (from.champion_id === to.champion_id) return;

        const marker = manager.get(flow.active_marker_piece_id ?? -1);
        if (marker?.components.board_game_piece?.champion_id !== from.champion_id) {
            return;
        }
        if ((from.mana[payload.color] ?? 0) <= 0) return;
        if (board_game_mana_held(to.mana) >= champion_mana_cap()) return;

        const roommates = champions_on_same_section(manager, from.champion_id);
        if (!roommates.some((other) => other.champion_id === to.champion_id)) return;
        if (!spend_action_point(flow)) return;

        from.mana[payload.color] -= 1;
        to.mana[payload.color] += 1;
        if (combat.selected_mana_color === payload.color && from.mana[payload.color] <= 0) {
            combat.selected_mana_color = null;
        }
        combat.status_text = `${from.name} gave ${payload.color} to ${to.name}`;
        const events = get_event_queue(manager);
        if (events) {
            enqueue_registered_event(events, {
                type: "message_prompt",
                payload: {
                    text: `${from.name} gave ${payload.color} to ${to.name}`,
                },
            });
        }
    },
};
