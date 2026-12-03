import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { darken_palette, make_explosion_palette } from "../03_helpers/fx/explosion_palette";
import { spawn_fx_ring } from "./spawn_fx_ring";

type ring_burst_layer_type = {
    size_min: number;
    size_max: number;
    min_thickness: number;
    max_thickness: number;
    min_transparency: number;
    max_transparency: number;
    duration_ms: number;
    delay_ms: number;
    fixed_colors?: [string, string, string];
};

const white_palette: [string, string, string] = ["#ffffff", "#f0f0f0", "#d0d0d0"];
const black_palette: [string, string, string] = ["#404040", "#1a1a1a", "#000000"];

/** Softer multi-ring burst with light white/black accents. */
const ring_burst_layers: readonly ring_burst_layer_type[] = [
    {
        size_min: 4,
        size_max: 36,
        min_thickness: 14,
        max_thickness: 5,
        min_transparency: 0.05,
        max_transparency: 0.9,
        duration_ms: 280,
        delay_ms: 0,
    },
    {
        size_min: 8,
        size_max: 64,
        min_thickness: 12,
        max_thickness: 4,
        min_transparency: 0.08,
        max_transparency: 0.95,
        duration_ms: 380,
        delay_ms: 20,
    },
    {
        size_min: 12,
        size_max: 90,
        min_thickness: 10,
        max_thickness: 3,
        min_transparency: 0.1,
        max_transparency: 1,
        duration_ms: 420,
        delay_ms: 36,
        fixed_colors: white_palette,
    },
    {
        size_min: 18,
        size_max: 120,
        min_thickness: 11,
        max_thickness: 3.5,
        min_transparency: 0.1,
        max_transparency: 0.98,
        duration_ms: 500,
        delay_ms: 50,
    },
    {
        size_min: 24,
        size_max: 150,
        min_thickness: 8,
        max_thickness: 2.5,
        min_transparency: 0.15,
        max_transparency: 1,
        duration_ms: 480,
        delay_ms: 70,
        fixed_colors: black_palette,
    },
    {
        size_min: 30,
        size_max: 180,
        min_thickness: 9,
        max_thickness: 2,
        min_transparency: 0.18,
        max_transparency: 1,
        duration_ms: 560,
        delay_ms: 90,
    },
];

export type spawn_ring_burst_opts_type = {
    x: number;
    y: number;
    tick: number;
    rng: rng_definition;
    colors?: [string, string, string];
};

/** Composite FX: multi-ring explosion; color layers + soft white/black accents. */
export function spawn_ring_burst(manager: entity_manager_definition, opts: spawn_ring_burst_opts_type) {
    const base_palette = opts.colors ?? make_explosion_palette(opts.rng);
    const color_layer_count = ring_burst_layers.filter((l) => !l.fixed_colors).length;
    let color_layer_index = 0;
    const spawned = [];

    for (const layer of ring_burst_layers) {
        let colors: [string, string, string];
        if (layer.fixed_colors) {
            colors = layer.fixed_colors;
        } else {
            const outer_t = color_layer_count <= 1 ? 0 : color_layer_index / (color_layer_count - 1);
            color_layer_index++;
            colors = darken_palette(base_palette, outer_t * 0.7);
        }

        spawned.push(
            spawn_fx_ring(manager, {
                x: opts.x,
                y: opts.y,
                tick: opts.tick,
                size_min: layer.size_min,
                size_max: layer.size_max,
                min_thickness: layer.min_thickness,
                max_thickness: layer.max_thickness,
                min_transparency: layer.min_transparency,
                max_transparency: layer.max_transparency,
                duration_ms: layer.duration_ms,
                delay_ms: layer.delay_ms,
                colors,
            }),
        );
    }

    return spawned;
}
