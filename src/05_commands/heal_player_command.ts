import type { command_handler_type } from "./command_handler";
import { get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { get_word_grid } from "../03_helpers/wordgrid/get_word_grid";
import { sim_config } from "../../sim_config";

export type heal_player_command_type = command_handler_type;

export const heal_player_command: heal_player_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.player_id !== "string") return;
        const amount = payload.amount;
        if (typeof amount !== "number" || amount <= 0) return;

        const combat = get_board_game_combat(manager);
        if (combat) {
            const before = combat.player_life[payload.player_id] ?? 0;
            combat.player_life[payload.player_id] = Math.min(combat.player_life_max, before + amount);
        }

        const grid = get_word_grid(manager);
        if (grid && (payload.player_id === "p1" || payload.player_id === "p2")) {
            const max = sim_config.word_grid.starting_life;
            grid.life_points[payload.player_id] = Math.min(max, grid.life_points[payload.player_id] + amount);
        }
    },
};
