import type { mana_color_type, word_grid_champion_slot_type, word_grid_player_id_type } from "../wordgrid/word_grid_types";

export type word_grid_champion_component_type = {
    champion_id: string;
    player_id: word_grid_player_id_type;
    slot: word_grid_champion_slot_type;
    name: string;
    liked_words: string[];
    mana: Record<mana_color_type, number>;
};
