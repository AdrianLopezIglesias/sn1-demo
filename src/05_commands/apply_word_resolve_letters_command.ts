import type { command_handler_type } from "./command_handler";
import { get_word_grid, get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";
import { apply_word_resolve_refill } from "../03_helpers/wordgrid/apply_word_resolve_refill";
import type { mana_color_type } from "../01_types/wordgrid/word_grid_types";

export type apply_word_resolve_letters_command_type = command_handler_type;

export const apply_word_resolve_letters_command: apply_word_resolve_letters_command_type = {
    execute(manager, rng) {
        const grid = get_word_grid(manager);
        const resolve = grid?.resolve;
        if (!grid || !resolve) return;
        const champ = get_word_grid_champions(manager).find(
            (entity) => entity.components.word_grid_champion!.champion_id === resolve.champion_id,
        )?.components.word_grid_champion;
        if (champ) {
            for (const letter of resolve.letters) {
                champ.mana[letter.color as mana_color_type] += 1;
            }
        }
        apply_word_resolve_refill(grid, rng);
    },
};
