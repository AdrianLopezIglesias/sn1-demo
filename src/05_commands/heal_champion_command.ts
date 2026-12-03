import type { command_handler_type } from "./command_handler";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";

export type heal_champion_command_type = command_handler_type;

export const heal_champion_command: heal_champion_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        const amount = payload.amount;
        if (typeof amount !== "number" || amount <= 0) return;
        const champ = find_champion(manager, payload.champion_id);
        if (!champ) return;
        champ.life_points = Math.min(champ.life_points_max, champ.life_points + amount);
    },
};
