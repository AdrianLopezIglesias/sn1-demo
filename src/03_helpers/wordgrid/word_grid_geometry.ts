import type { word_grid_component_type } from "../../01_types/components/word_grid_component";
import type { word_grid_cell_type, word_grid_selection_type } from "../../01_types/wordgrid/word_grid_types";

export function cell_rect(grid: word_grid_component_type, row: number, col: number): { x: number; y: number; w: number; h: number } {
    const step = grid.cell_size + grid.gap;
    return {
        x: grid.origin_x + col * step,
        y: grid.origin_y + row * step,
        w: grid.cell_size,
        h: grid.cell_size,
    };
}

export function grid_pixel_size(grid: word_grid_component_type): { w: number; h: number } {
    return {
        w: grid.cols * grid.cell_size + Math.max(0, grid.cols - 1) * grid.gap,
        h: grid.rows * grid.cell_size + Math.max(0, grid.rows - 1) * grid.gap,
    };
}

export function cell_at_point(grid: word_grid_component_type, x: number, y: number): { row: number; col: number } | null {
    const { w, h } = grid_pixel_size(grid);
    if (x < grid.origin_x || y < grid.origin_y) return null;
    if (x > grid.origin_x + w || y > grid.origin_y + h) return null;

    const step = grid.cell_size + grid.gap;
    const col = Math.floor((x - grid.origin_x) / step);
    const row = Math.floor((y - grid.origin_y) / step);
    if (row < 0 || col < 0 || row >= grid.rows || col >= grid.cols) return null;

    const local_x = x - grid.origin_x - col * step;
    const local_y = y - grid.origin_y - row * step;
    if (local_x > grid.cell_size || local_y > grid.cell_size) return null;
    return { row, col };
}

export function cells_in_selection(selection: word_grid_selection_type): { row: number; col: number }[] {
    const cells: { row: number; col: number }[] = [];
    if (selection.axis === "row") {
        const row = selection.start_row;
        const from = selection.start_col;
        const to = selection.end_col;
        const step = to >= from ? 1 : -1;
        for (let col = from; col !== to + step; col += step) {
            cells.push({ row, col });
        }
        return cells;
    }
    const col = selection.start_col;
    const from = selection.start_row;
    const to = selection.end_row;
    const step = to >= from ? 1 : -1;
    for (let row = from; row !== to + step; row += step) {
        cells.push({ row, col });
    }
    return cells;
}

export function word_from_selection(cells: word_grid_cell_type[][], selection: word_grid_selection_type): string {
    return cells_in_selection(selection)
        .map((c) => cells[c.row][c.col].letter)
        .join("");
}

export function is_same_cell(a: { row: number; col: number }, b: { row: number; col: number }): boolean {
    return a.row === b.row && a.col === b.col;
}
