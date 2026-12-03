import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import { board_game_mana_colors } from "../boardgame/mana_colors";
import { get_entity_center } from "../math/geometry";

export const base_region_offset = 500;
export const base_region_count = 4;

export function base_region_point(
    base_x: number,
    base_y: number,
    region_index: number,
    offset: number = base_region_offset,
): { x: number; y: number } {
    const angle = ((region_index % base_region_count) * 90 * Math.PI) / 180;
    return {
        x: base_x + Math.cos(angle) * offset,
        y: base_y + Math.sin(angle) * offset,
    };
}

export function distance_band_score(dist: number): number {
    if (dist < 80) return 6;
    if (dist < 200) return 5;
    if (dist < 400) return 4;
    if (dist < 800) return 3;
    if (dist < 1500) return 2;
    return 1;
}

export function shuffle_mana_colors(rng: rng_definition): board_game_mana_color_type[] {
    const colors = [...board_game_mana_colors];
    for (let i = colors.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = colors[i];
        colors[i] = colors[j];
        colors[j] = tmp;
    }
    return colors;
}

export function mana_colors_with_pref(rng: rng_definition, pref?: board_game_mana_color_type): board_game_mana_color_type[] {
    const colors = shuffle_mana_colors(rng);
    if (!pref) return colors;
    const i = colors.indexOf(pref);
    if (i > 0) {
        colors.splice(i, 1);
        colors.unshift(pref);
    } else if (i < 0) {
        colors.unshift(pref);
    }
    return colors;
}

export function color_rank_score(rank: readonly board_game_mana_color_type[], color: board_game_mana_color_type): number {
    const i = rank.indexOf(color);
    if (i < 0) return 1;
    return rank.length - i;
}

export function nearest_owned_base_id(manager: entity_manager_definition, team_id: string, x: number, y: number): number | null {
    const bases = manager.query(["controllable", "location"]);
    let best_id: number | null = null;
    let best_dist = Infinity;
    for (const base of bases) {
        const ctrl = base.components.controllable!;
        if (ctrl.owner !== team_id) continue;
        if (ctrl.conversion) continue;
        const c = get_entity_center(base);
        const dist = Math.hypot(c.x - x, c.y - y);
        if (dist >= best_dist) continue;
        best_dist = dist;
        best_id = base.id;
    }
    return best_id;
}
