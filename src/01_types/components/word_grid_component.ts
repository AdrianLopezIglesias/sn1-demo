import type { mana_color_type, word_grid_cell_type, word_grid_player_id_type, word_grid_selection_type } from "../wordgrid/word_grid_types";
import type { word_grid_pending_move_type } from "../wordgrid/word_grid_move_types";

export type word_grid_bounce_type = {
    ticks_left: number;
    cells: { row: number; col: number }[];
};

export type word_grid_resolve_phase_type = "letters" | "reveal";

export type word_grid_resolve_letter_type = {
    row: number;
    col: number;
    letter: string;
    color: mana_color_type;
};

export type word_grid_resolve_reveal_type = {
    row: number;
    col: number;
    cell: word_grid_cell_type;
};

export type word_grid_fx_ring_type = {
    x: number;
    y: number;
    color: mana_color_type;
    age_ticks: number;
    duration_ticks: number;
};

export type word_grid_mana_drop_type = {
    color: mana_color_type;
    from_x: number;
    from_y: number;
    to_x: number;
    to_y: number;
    age_ticks: number;
    duration_ticks: number;
    champion_id: string;
    apply_on_land: boolean;
};

export type word_grid_float_text_type = {
    text: string;
    age_ticks: number;
    duration_ticks: number;
};

export type word_grid_resolve_type = {
    phase: word_grid_resolve_phase_type;
    champion_id: string;
    champion_name: string;
    word: string;
    next_player_id: word_grid_player_id_type;
    letters: word_grid_resolve_letter_type[];
    letter_index: number;
    reveals: word_grid_resolve_reveal_type[];
    reveal_index: number;
    pending_cells: word_grid_cell_type[][];
    wait_ticks: number;
    cinema_started: boolean;
};

export type word_grid_component_type = {
    rows: number;
    cols: number;
    origin_x: number;
    origin_y: number;
    cell_size: number;
    gap: number;
    cells: word_grid_cell_type[][];
    current_player_id: word_grid_player_id_type;
    selection: word_grid_selection_type | null;
    is_pointer_down: boolean;
    bounce: word_grid_bounce_type | null;
    resolve: word_grid_resolve_type | null;
    fx_rings: word_grid_fx_ring_type[];
    mana_drops: word_grid_mana_drop_type[];
    float_texts: word_grid_float_text_type[];
    status_text: string;
    mana_colors: readonly mana_color_type[];
    life_points: Record<word_grid_player_id_type, number>;
    winner: word_grid_player_id_type | null;
    pending_move: word_grid_pending_move_type | null;
};
