import type { word_grid_cell_type } from "../../01_types/wordgrid/word_grid_types";
import type { rng_definition } from "../../02_engine/rng";
import { random_letter, random_mana_color } from "./mana_colors";
import { count_matchable_words } from "./count_matchable_words";

const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function make_empty(rows: number, cols: number): (word_grid_cell_type | null)[][] {
    const grid: (word_grid_cell_type | null)[][] = [];
    for (let r = 0; r < rows; r++) {
        const row: (word_grid_cell_type | null)[] = [];
        for (let c = 0; c < cols; c++) row.push(null);
        grid.push(row);
    }
    return grid;
}

function place_word(
    grid: (word_grid_cell_type | null)[][],
    word: string,
    row: number,
    col: number,
    d_row: number,
    d_col: number,
    rng: rng_definition,
): void {
    for (let i = 0; i < word.length; i++) {
        const r = row + d_row * i;
        const c = col + d_col * i;
        grid[r][c] = {
            letter: word[i],
            color: grid[r][c]?.color ?? random_mana_color(rng),
        };
    }
}

function fill_empty(grid: (word_grid_cell_type | null)[][], rng: rng_definition): word_grid_cell_type[][] {
    return grid.map((row) =>
        row.map(
            (cell) =>
                cell ?? {
                    letter: random_letter(rng),
                    color: random_mana_color(rng),
                },
        ),
    );
}

function pick_distinct_words(rng: rng_definition, words: readonly string[], count: number): string[] {
    const pool = [...words];
    const picked: string[] = [];
    while (pool.length > 0 && picked.length < count) {
        const i = rng.generate_int(0, pool.length - 1);
        picked.push(pool.splice(i, 1)[0]);
    }
    return picked;
}

function can_place(grid: (word_grid_cell_type | null)[][], word: string, row: number, col: number, d_row: number, d_col: number): boolean {
    const rows = grid.length;
    const cols = grid[0].length;
    for (let i = 0; i < word.length; i++) {
        const r = row + d_row * i;
        const c = col + d_col * i;
        if (r < 0 || c < 0 || r >= rows || c >= cols) return false;
        const existing = grid[r][c];
        if (existing && existing.letter !== word[i]) return false;
    }
    return true;
}

type word_slot_type = {
    row: number;
    col: number;
    d_row: number;
    d_col: number;
    letters: string;
};

function collect_slots(grid: (word_grid_cell_type | null)[][], word: string): word_slot_type[] {
    const rows = grid.length;
    const cols = grid[0].length;
    const dirs = [
        { d_row: 0, d_col: 1 },
        { d_row: 0, d_col: -1 },
        { d_row: 1, d_col: 0 },
        { d_row: -1, d_col: 0 },
    ];
    const slots: word_slot_type[] = [];
    for (const dir of dirs) {
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                if (can_place(grid, word, row, col, dir.d_row, dir.d_col)) {
                    slots.push({ row, col, ...dir, letters: word });
                }
            }
        }
    }
    return slots;
}

function plant_packed(grid: (word_grid_cell_type | null)[][], words: readonly string[], rng: rng_definition): number {
    let planted = 0;
    for (const word of words) {
        const slots = collect_slots(grid, word);
        if (slots.length === 0) continue;
        const slot = slots[rng.generate_int(0, slots.length - 1)];
        place_word(grid, slot.letters, slot.row, slot.col, slot.d_row, slot.d_col, rng);
        planted += 1;
    }
    return planted;
}

export function build_playable_grid(
    rng: rng_definition,
    required_words: readonly string[],
    rows: number,
    cols: number,
    min_matchable: number,
    plant_words?: readonly string[],
): word_grid_cell_type[][] {
    const extras = (plant_words ?? required_words).filter((word) => !required_words.includes(word));
    for (let attempt = 0; attempt < 80; attempt++) {
        const scratch = make_empty(rows, cols);
        const required = pick_distinct_words(rng, required_words, required_words.length);
        if (plant_packed(scratch, required, rng) < required_words.length) continue;
        plant_packed(scratch, pick_distinct_words(rng, extras, extras.length), rng);
        const filled = fill_empty(scratch, rng);
        if (count_matchable_words(filled, required_words) >= min_matchable) {
            return filled;
        }
    }

    const fallback = make_empty(rows, cols);
    plant_packed(fallback, pick_distinct_words(rng, required_words, required_words.length), rng);
    plant_packed(fallback, pick_distinct_words(rng, extras, extras.length), rng);
    return fill_empty(fallback, rng);
}

export function clone_cells(cells: word_grid_cell_type[][]): word_grid_cell_type[][] {
    return cells.map((row) => row.map((cell) => ({ ...cell })));
}

export function recolor_cells(cells: word_grid_cell_type[][], rng: rng_definition): void {
    for (const row of cells) {
        for (const cell of row) {
            cell.color = random_mana_color(rng);
        }
    }
}

export function refill_cells(cells: word_grid_cell_type[][], targets: { row: number; col: number }[], rng: rng_definition): void {
    for (const t of targets) {
        cells[t.row][t.col] = {
            letter: letters[rng.generate_int(0, 25)],
            color: random_mana_color(rng),
        };
    }
}

export function ensure_min_matchable(
    cells: word_grid_cell_type[][],
    required_words: readonly string[],
    rng: rng_definition,
    min_matchable: number,
    plant_words?: readonly string[],
): word_grid_cell_type[][] {
    if (count_matchable_words(cells, required_words) >= min_matchable) return cells;
    return build_playable_grid(rng, required_words, cells.length, cells[0].length, min_matchable, plant_words);
}
