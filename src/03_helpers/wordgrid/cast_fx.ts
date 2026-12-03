import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { word_grid_component_type } from "../../01_types/components/word_grid_component";
import type { mana_color_type } from "../../01_types/wordgrid/word_grid_types";
import { mana_colors } from "./mana_colors";
import { mana_pip_center } from "./word_grid_hud";
import { grid_pixel_size } from "./word_grid_geometry";
import { spawn_float_text } from "../../08_spwaners/spawn_float_text";

const burst_ticks = 36;

export function push_cast_banner(manager: entity_manager_definition, grid: word_grid_component_type, text: string, tick: number): void {
    const { w } = grid_pixel_size(grid);
    spawn_float_text(manager, {
        x: grid.origin_x + w / 2,
        y: grid.origin_y - 18,
        tick,
        text,
        color: "#fff3b0",
        font_size: 26,
        duration_ms: 1600,
        fade_in_ms: 80,
        fade_out_ms: 400,
        rise_ms: 1200,
        rise_distance: 28,
        overlay: true,
    });
}

export function explode_spent_mana(grid: word_grid_component_type, caster_ent: entity_type, spent: Record<mana_color_type, number>): void {
    const loc = caster_ent.components.location;
    const champ = caster_ent.components.word_grid_champion;
    if (!loc || !champ) return;
    const card_x = loc.x.value;
    const card_y = loc.y.value;
    const side = champ.player_id === "p1" ? -1 : 1;
    let n = 0;
    for (const color of mana_colors) {
        const count = spent[color];
        if (count <= 0) continue;
        const pip = mana_pip_center(card_x, card_y, color);
        grid.fx_rings.push({
            x: pip.x,
            y: pip.y,
            color,
            age_ticks: 0,
            duration_ticks: 28,
        });
        for (let i = 0; i < count; i++) {
            const spread = (i - (count - 1) / 2) * 18;
            grid.mana_drops.push({
                color,
                from_x: pip.x,
                from_y: pip.y,
                to_x: pip.x + side * (70 + n * 8),
                to_y: pip.y + spread - 24,
                age_ticks: 0,
                duration_ticks: burst_ticks,
                champion_id: champ.champion_id,
                apply_on_land: false,
            });
            n += 1;
        }
    }
}
