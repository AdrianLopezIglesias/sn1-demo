import type { command_handler_type } from "./command_handler";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { find_champion } from "../03_helpers/boardgame/get_board_game_combat";
import { is_champion_mana_full } from "../03_helpers/boardgame/mana_cost";

export type grant_champion_mana_command_type = command_handler_type;

export const grant_champion_mana_command: grant_champion_mana_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.color !== "string") return;
        const amount = typeof payload.amount === "number" ? payload.amount : 0;
        if (amount <= 0) return;
        const champ = find_champion(manager, payload.champion_id);
        if (!champ || champ.life_points <= 0) return;
        const color = payload.color as board_game_mana_color_type;
        for (let i = 0; i < amount; i++) {
            if (is_champion_mana_full(champ.mana)) return;
            champ.mana[color] += 1;
        }
    },
};
