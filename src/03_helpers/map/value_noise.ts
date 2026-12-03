import type { rng_definition } from "../../02_engine/rng";

export type value_noise_type = {
    sample(u: number, v: number): number;
};

function smooth(t: number): number {
    return t * t * (3 - 2 * t);
}

function lattice(rng: rng_definition, cells: number): number[][] {
    const grid: number[][] = [];
    for (let y = 0; y <= cells; y++) {
        const row: number[] = [];
        for (let x = 0; x <= cells; x++) row.push(rng.generate());
        grid.push(row);
    }
    return grid;
}

function sample_lattice(grid: number[][], cells: number, u: number, v: number): number {
    const fx = Math.min(Math.max(u, 0), 1) * cells;
    const fy = Math.min(Math.max(v, 0), 1) * cells;
    const x0 = Math.min(Math.floor(fx), cells - 1);
    const y0 = Math.min(Math.floor(fy), cells - 1);
    const tx = smooth(fx - x0);
    const ty = smooth(fy - y0);
    const a = grid[y0]![x0]!;
    const b = grid[y0]![x0 + 1]!;
    const c = grid[y0 + 1]![x0]!;
    const d = grid[y0 + 1]![x0 + 1]!;
    const top = a + (b - a) * tx;
    const bottom = c + (d - c) * tx;
    return top + (bottom - top) * ty;
}

// Seeded layered value noise over the unit square: smooth hills, a few per side.
export function make_value_noise(rng: rng_definition, base_cells: number, octaves: number): value_noise_type {
    const layers: { grid: number[][]; cells: number; amp: number }[] = [];
    let cells = base_cells;
    let amp = 1;
    for (let i = 0; i < octaves; i++) {
        layers.push({ grid: lattice(rng, cells), cells, amp });
        cells = cells * 2;
        amp = amp * 0.5;
    }
    let total_amp = 0;
    for (const layer of layers) total_amp += layer.amp;
    return {
        sample(u, v) {
            let sum = 0;
            for (const layer of layers) sum += sample_lattice(layer.grid, layer.cells, u, v) * layer.amp;
            return sum / total_amp;
        },
    };
}
