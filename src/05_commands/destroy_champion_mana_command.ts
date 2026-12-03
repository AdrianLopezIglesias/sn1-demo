import type { command_handler_type } from "./command_handler";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { find_champion, get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { get_match_flow, spend_action_point } from "../03_helpers/boardgame/match_flow";
import { board_game_mana_colors } from "../03_helpers/boardgame/mana_colors";

export type destroy_champion_mana_command_type = command_handler_type;

function is_mana_color(value: string): value is board_game_mana_color_type {
    return (board_game_mana_colors as readonly string[]).includes(value);
}

export const destroy_champion_mana_command: destroy_champion_mana_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.color !== "string" || !is_mana_color(payload.color)) {
            return;
        }

        const flow = get_match_flow(manager);
        const combat = get_board_game_combat(manager);
        const champ = find_champion(manager, payload.champion_id);
        if (!flow || !combat || !champ || champ.life_points <= 0) return;
        if (flow.phase_id !== "main") return;

        const marker = manager.get(flow.active_marker_piece_id ?? -1);
        if (marker?.components.board_game_piece?.champion_id !== champ.champion_id) {
            return;
        }
        if ((champ.mana[payload.color] ?? 0) <= 0) return;
        if (!spend_action_point(flow)) return;

        champ.mana[payload.color] -= 1;
        if (combat.selected_mana_color === payload.color && champ.mana[payload.color] <= 0) {
            combat.selected_mana_color = null;
        }
        combat.status_text = `${champ.name} destroyed 1 ${payload.color}`;
    },
};
