import type { command_handler_type } from "./command_handler";
import type { board_game_status_id_type } from "../01_types/boardgame/board_game_combat_types";
import { find_champion, get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { apply_or_stack_status } from "../03_helpers/boardgame/board_game_status";

export type apply_champion_status_command_type = command_handler_type;

export const apply_champion_status_command: apply_champion_status_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.status_id !== "string") return;
        const level = typeof payload.level === "number" ? payload.level : 1;
        const duration_turns = typeof payload.duration_turns === "number" ? payload.duration_turns : 1;
        const champ = find_champion(manager, payload.champion_id);
        const combat = get_board_game_combat(manager);
        if (!champ || !combat) return;
        apply_or_stack_status(champ, payload.status_id as board_game_status_id_type, level, combat.turn_clock, duration_turns);
    },
};
