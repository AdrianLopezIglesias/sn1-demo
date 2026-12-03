import type { command_handler_type } from "./command_handler";
import { get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";
import { add_mana_bag, take_random_mana } from "../03_helpers/wordgrid/mana_cost";

export type steal_mana_command_type = command_handler_type;

export const steal_mana_command: steal_mana_command_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload) return;
        if (typeof payload.from_champion_id !== "string") return;
        if (typeof payload.to_champion_id !== "string") return;
        const amount = typeof payload.amount === "number" ? payload.amount : 0;
        if (amount <= 0) return;
        const champs = get_word_grid_champions(manager);
        const from = champs.find((e) => e.components.word_grid_champion!.champion_id === payload.from_champion_id)?.components
            .word_grid_champion;
        const to = champs.find((e) => e.components.word_grid_champion!.champion_id === payload.to_champion_id)?.components
            .word_grid_champion;
        if (!from || !to) return;
        add_mana_bag(to.mana, take_random_mana(from.mana, amount, rng));
    },
};
