import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { fire_variant_ids } from "../01_types/components/fx_fire_component";
import { with_test_fx_lab } from "../04_builders/with_test_fx_lab";
import { fire_variant_profile } from "../03_helpers/fx/fire_variants";
import { fire_color_presets } from "../07_data/fx_catalog";
import { spawn_fx_fire } from "./spawn_fx_fire";

type subvariant_type = {
    id: string;
    title: string;
    size_scale: number;
    intensity: number;
    speed: number;
};

const subvariants: subvariant_type[] = [
    { id: "default", title: "default", size_scale: 1, intensity: 1, speed: 1 },
    { id: "small", title: "small", size_scale: 0.52, intensity: 0.7, speed: 1 },
    { id: "large", title: "large", size_scale: 1.55, intensity: 1.15, speed: 1 },
    { id: "slow", title: "slow", size_scale: 1, intensity: 1, speed: 0.42 },
    { id: "fast", title: "fast", size_scale: 1, intensity: 1.1, speed: 1.75 },
];

export function spawn_test_fx_grid(manager: entity_manager_definition, width: number, height: number, tick: number): void {
    const col_titles = subvariants.map((s) => s.title);
    const row_titles = fire_variant_ids.map((id) => fire_variant_profile(id).title);
    const colors: [string, string, string] = [fire_color_presets.default[0], fire_color_presets.default[1], fire_color_presets.default[2]];

    pipe(
        manager.spawn(),
        with_test_fx_lab({
            col_titles,
            row_titles,
            colors,
        }),
    );

    const header_h = 44;
    const pad_x = 28;
    const pad_y = 12;
    const cols = subvariants.length;
    const rows = fire_variant_ids.length;
    const cell_w = Math.max(72, (width - pad_x * 2) / cols);
    const cell_h = Math.max(56, (height - header_h - pad_y) / rows);
    const scale = Math.min(cell_w, cell_h) / 118;

    for (let r = 0; r < rows; r++) {
        const variant = fire_variant_ids[r];
        const profile = fire_variant_profile(variant);
        for (let c = 0; c < cols; c++) {
            const sub = subvariants[c];
            const x = pad_x + (c + 0.5) * cell_w;
            const y = header_h + (r + 0.78) * cell_h;
            spawn_fx_fire(manager, {
                x,
                y,
                tick,
                variant,
                colors,
                size: Math.max(12, profile.height * 62 * sub.size_scale * scale),
                intensity: sub.intensity,
                speed: sub.speed,
                duration_ms: 0,
                seed: (r + 1) * 101 + (c + 1) * 17,
                label: `${profile.title} / ${sub.title}`,
            });
        }
    }
}
