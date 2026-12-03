import type { command_handler_type } from "./command_handler";
import { get_word_grid, get_word_grid_champions } from "../03_helpers/wordgrid/get_word_grid";
import { cells_in_selection, word_from_selection } from "../03_helpers/wordgrid/word_grid_geometry";
import { begin_word_resolve } from "../03_helpers/wordgrid/begin_word_resolve";
import { sim_config } from "../../sim_config";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";

export type resolve_word_grid_selection_command_type = command_handler_type;

export const resolve_word_grid_selection_command: resolve_word_grid_selection_command_type = {
    execute(manager, rng) {
        const grid = get_word_grid(manager);
        if (!grid || !grid.selection) return;
        if (grid.bounce || grid.resolve || grid.winner) return;

        const selected = cells_in_selection(grid.selection);
        if (selected.length === 0) {
            grid.selection = null;
            return;
        }

        const word = word_from_selection(grid.cells, grid.selection);
        const champions = get_word_grid_champions(manager);
        const match = champions.find((e) => {
            const c = e.components.word_grid_champion!;
            return c.player_id === grid.current_player_id && c.liked_words.includes(word);
        });

        if (!match) {
            grid.bounce = {
                ticks_left: sim_config.word_grid.bounce_ticks,
                cells: selected,
            };
            grid.status_text = "No match";
            return;
        }

        begin_word_resolve(manager, rng, match.components.word_grid_champion!, selected, word);
        const commands = get_command_queue(manager);
        if (commands) {
            enqueue_command(commands, { action: "start_word_resolve_cinema" });
        }
    },
};
