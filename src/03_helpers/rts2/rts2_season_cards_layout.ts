import type { dock_rect_type } from "./rts2_dock_layout";

export const rts2_season_card_w = 210;
export const rts2_season_card_h = 54;
const margin = 12;
const gap = 6;

// One card per season, stacked down from the top-left corner of the map.
export function rts2_season_card_rect(index: number): dock_rect_type {
    return { x: margin, y: margin + index * (rts2_season_card_h + gap), w: rts2_season_card_w, h: rts2_season_card_h };
}
