import type { command_handler_type } from "./command_handler";
import type { board_game_status_polarity_type } from "../01_types/boardgame/board_game_combat_types";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";
import { remove_random_status_levels } from "../03_helpers/boardgame/board_game_status";

export type remove_champion_status_command_type = command_handler_type;

export const remove_champion_status_command: remove_champion_status_command_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        const levels = typeof payload.levels === "number" ? payload.levels : 0;
        const polarity =
            payload.polarity === "buff" || payload.polarity === "debuff" ? (payload.polarity as board_game_status_polarity_type) : "debuff";
        const champ = find_champion(manager, payload.champion_id);
        if (!champ || levels <= 0) return;
        if (payload.pick !== "random") return;
        remove_random_status_levels(champ, polarity, levels, rng);
    },
};
