import type { mana_color_type } from "../../01_types/wordgrid/word_grid_types";
import { mana_colors } from "./mana_colors";

export const word_grid_card_w = 248;
export const word_grid_card_h = 250;
export const word_grid_mana_strip_w = 72;

export function mana_pool_rect(card_x: number, card_y: number): { x: number; y: number; w: number; h: number } {
    return {
        x: card_x + word_grid_card_w - word_grid_mana_strip_w - 6,
        y: card_y + 10,
        w: word_grid_mana_strip_w,
        h: word_grid_card_h - 20,
    };
}

export function mana_pip_rect(card_x: number, card_y: number, color: mana_color_type): { x: number; y: number; w: number; h: number } {
    const i = mana_colors.indexOf(color);
    const pool = mana_pool_rect(card_x, card_y);
    return {
        x: pool.x + 8,
        y: pool.y + 10 + Math.max(0, i) * 42,
        w: 16,
        h: 16,
    };
}

export function card_contains(card_x: number, card_y: number, x: number, y: number): boolean {
    return x >= card_x && y >= card_y && x <= card_x + word_grid_card_w && y <= card_y + word_grid_card_h;
}

export function move_button_rect(card_x: number, card_y: number, index: number): { x: number; y: number; w: number; h: number } {
    return {
        x: card_x + 8,
        y: card_y + 142 + index * 26,
        w: word_grid_card_w - word_grid_mana_strip_w - 20,
        h: 24,
    };
}

export function mana_pip_center(card_x: number, card_y: number, color: mana_color_type): { x: number; y: number } {
    const r = mana_pip_rect(card_x, card_y, color);
    return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}
