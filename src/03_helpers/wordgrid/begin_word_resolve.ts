import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { mana_color_type } from "../../01_types/wordgrid/word_grid_types";
import type { word_grid_champion_component_type } from "../../01_types/components/word_grid_champion_component";
import { get_word_grid } from "./get_word_grid";
import { clone_cells, ensure_min_matchable, refill_cells } from "./build_word_grid";
import { all_liked_words, liked_words_for_player } from "../../07_data/word_grid_champions";
import { sim_config } from "../../../sim_config";

export function begin_word_resolve(
    manager: entity_manager_definition,
    rng: rng_definition,
    champ: word_grid_champion_component_type,
    selected: { row: number; col: number }[],
    word: string,
): boolean {
    const grid = get_word_grid(manager);
    if (!grid || selected.length === 0) return false;

    const next_player_id = grid.current_player_id === "p1" ? "p2" : "p1";
    const pending_cells = clone_cells(grid.cells);
    refill_cells(pending_cells, selected, rng);
    const next_cells = ensure_min_matchable(
        pending_cells,
        liked_words_for_player(next_player_id),
        rng,
        sim_config.word_grid.min_matchable,
        all_liked_words(),
    );

    grid.is_pointer_down = false;
    grid.selection = null;
    grid.pending_move = null;
    grid.status_text = `${champ.name}  ${word}`;
    grid.resolve = {
        phase: "letters",
        champion_id: champ.champion_id,
        champion_name: champ.name,
        word,
        next_player_id,
        letters: selected.map((c) => ({
            row: c.row,
            col: c.col,
            letter: grid.cells[c.row][c.col].letter,
            color: grid.cells[c.row][c.col].color as mana_color_type,
        })),
        letter_index: 0,
        reveals: selected.map((c) => ({
            row: c.row,
            col: c.col,
            cell: next_cells[c.row][c.col],
        })),
        reveal_index: 0,
        pending_cells: next_cells,
        wait_ticks: 0,
        cinema_started: false,
    };
    return true;
}
