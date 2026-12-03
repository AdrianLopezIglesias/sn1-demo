export type mana_color_type = "red" | "green" | "blue" | "yellow" | "purple";

export type word_grid_player_id_type = "p1" | "p2";

export type word_grid_champion_slot_type = "C1" | "C2" | "C3";

export type word_grid_cell_type = {
    letter: string;
    color: mana_color_type;
};

export type word_grid_axis_type = "row" | "col";

export type word_grid_selection_type = {
    axis: word_grid_axis_type;
    start_row: number;
    start_col: number;
    end_row: number;
    end_col: number;
};

export type word_grid_champion_def_type = {
    champion_id: string;
    player_id: word_grid_player_id_type;
    slot: word_grid_champion_slot_type;
    name: string;
    liked_words: readonly string[];
};
