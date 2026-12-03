import type { command_handler_type } from "./command_handler";
import { get_word_grid } from "../03_helpers/wordgrid/get_word_grid";

export type finish_word_resolve_command_type = command_handler_type;

export const finish_word_resolve_command: finish_word_resolve_command_type = {
    execute(manager) {
        const grid = get_word_grid(manager);
        const resolve = grid?.resolve;
        if (!grid || !resolve) return;
        for (const item of resolve.reveals) {
            grid.cells[item.row][item.col] = { ...item.cell };
        }
        grid.current_player_id = resolve.next_player_id;
        grid.status_text = `${resolve.next_player_id} to play`;
        grid.resolve = null;
    },
};
