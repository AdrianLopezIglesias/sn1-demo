import type { god_sim_facility_id_type } from "../../01_types/godsim/god_sim_facility_id";
import { get_god_sim_facility } from "../../07_data/god_sim_facility_catalog";
import { god_sim_found_recipes } from "./god_sim_tree";
import { god_sim_found_hud_rect, type god_sim_layout_rect_type } from "./god_sim_layout";

export type god_sim_found_row_type = {
    facility_id: god_sim_facility_id_type;
    name: string;
    fill_color: string;
    index: number;
    rect: god_sim_layout_rect_type;
};

export function god_sim_found_rows(view_w: number, view_h: number): god_sim_found_row_type[] {
    const hud = god_sim_found_hud_rect(view_w, view_h);
    const recipes = god_sim_found_recipes();
    const title_h = 36;
    const gap = 6;
    const row_h = Math.min(40, Math.floor((hud.h - title_h - gap * recipes.length) / Math.max(1, recipes.length)));
    return recipes.map((recipe, index) => {
        const def = get_god_sim_facility(recipe.facility_id);
        return {
            facility_id: recipe.facility_id,
            name: def?.name ?? recipe.facility_id,
            fill_color: def?.fill_color ?? "#888888",
            index,
            rect: {
                x: hud.x,
                y: hud.y + title_h + index * (row_h + gap),
                w: hud.w,
                h: row_h,
            },
        };
    });
}

export function hit_god_sim_found_row(rows: readonly god_sim_found_row_type[], x: number, y: number): god_sim_found_row_type | undefined {
    return rows.find((row) => x >= row.rect.x && x <= row.rect.x + row.rect.w && y >= row.rect.y && y <= row.rect.y + row.rect.h);
}
