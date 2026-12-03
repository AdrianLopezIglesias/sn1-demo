import type { command_handler_type } from "./command_handler";
import { get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";
import { grant_random_mana } from "../03_helpers/wordgrid/mana_cost";

export type grant_mana_command_type = command_handler_type;

export const grant_mana_command: grant_mana_command_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        const amount = typeof payload.amount === "number" ? payload.amount : 0;
        if (amount <= 0) return;
        const champ = get_word_grid_champions(manager).find((e) => e.components.word_grid_champion!.champion_id === payload.champion_id)
            ?.components.word_grid_champion;
        if (!champ) return;
        grant_random_mana(champ.mana, amount, rng);
    },
};
