import type { word_grid_component_type } from "../../01_types/components/word_grid_component";
import type { rng_definition } from "../../02_engine/rng";
import { recolor_cells } from "./build_word_grid";

export function apply_word_resolve_refill(grid: word_grid_component_type, rng: rng_definition): void {
    const resolve = grid.resolve;
    if (!resolve) return;
    recolor_cells(resolve.pending_cells, rng);
    resolve.reveals = resolve.reveals.map((item) => ({
        ...item,
        cell: { ...resolve.pending_cells[item.row][item.col] },
    }));
    const selected = new Set(resolve.letters.map((letter) => `${letter.row},${letter.col}`));
    for (let row = 0; row < grid.rows; row++) {
        for (let col = 0; col < grid.cols; col++) {
            if (selected.has(`${row},${col}`)) continue;
            grid.cells[row][col] = { ...resolve.pending_cells[row][col] };
        }
    }
}
