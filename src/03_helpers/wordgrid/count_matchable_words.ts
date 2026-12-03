import type { word_grid_cell_type } from "../../01_types/wordgrid/word_grid_types";

function reverse_string(value: string): string {
    return value.split("").reverse().join("");
}

function row_string(cells: word_grid_cell_type[][], row: number): string {
    return cells[row].map((c) => c.letter).join("");
}

function col_string(cells: word_grid_cell_type[][], col: number): string {
    let out = "";
    for (let row = 0; row < cells.length; row++) {
        out += cells[row][col].letter;
    }
    return out;
}

export function count_matchable_words(cells: word_grid_cell_type[][], words: readonly string[]): number {
    return find_matchable_words(cells, words).length;
}

export function find_matchable_words(cells: word_grid_cell_type[][], words: readonly string[]): string[] {
    if (cells.length === 0) return [];
    const rows = cells.length;
    const cols = cells[0].length;
    const lines: string[] = [];

    for (let row = 0; row < rows; row++) {
        const line = row_string(cells, row);
        lines.push(line, reverse_string(line));
    }
    for (let col = 0; col < cols; col++) {
        const line = col_string(cells, col);
        lines.push(line, reverse_string(line));
    }

    const found: string[] = [];
    const seen = new Set<string>();
    for (const word of words) {
        if (seen.has(word)) continue;
        for (const line of lines) {
            if (line.includes(word)) {
                found.push(word);
                seen.add(word);
                break;
            }
        }
    }
    return found;
}
