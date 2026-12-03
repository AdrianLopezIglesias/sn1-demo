import type { word_grid_cell_type } from "../../01_types/wordgrid/word_grid_types";

export function find_word_placement(cells: word_grid_cell_type[][], word: string): { row: number; col: number }[] | null {
    if (cells.length === 0 || word.length === 0) return null;
    const rows = cells.length;
    const cols = cells[0].length;
    const dirs = [
        { dr: 0, dc: 1 },
        { dr: 0, dc: -1 },
        { dr: 1, dc: 0 },
        { dr: -1, dc: 0 },
    ];
    for (const dir of dirs) {
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const path: { row: number; col: number }[] = [];
                let ok = true;
                for (let i = 0; i < word.length; i++) {
                    const r = row + dir.dr * i;
                    const c = col + dir.dc * i;
                    if (r < 0 || c < 0 || r >= rows || c >= cols) {
                        ok = false;
                        break;
                    }
                    if (cells[r][c].letter !== word[i]) {
                        ok = false;
                        break;
                    }
                    path.push({ row: r, col: c });
                }
                if (ok) return path;
            }
        }
    }
    return null;
}
