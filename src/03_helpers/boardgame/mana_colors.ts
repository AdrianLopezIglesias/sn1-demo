import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { rng_definition } from "../../02_engine/rng";

export const board_game_mana_colors: readonly board_game_mana_color_type[] = ["red", "green", "blue", "yellow", "purple"];

export const board_game_mana_hex: Record<board_game_mana_color_type, string> = {
    red: "#e04545",
    green: "#3cb86a",
    blue: "#3d7eff",
    yellow: "#e6c21a",
    purple: "#a64de6",
};

export function empty_board_game_mana(): Record<board_game_mana_color_type, number> {
    return {
        red: 0,
        green: 0,
        blue: 0,
        yellow: 0,
        purple: 0,
    };
}

export function default_resource_spawn_weights(): Record<board_game_mana_color_type, number> {
    return {
        red: 1,
        green: 1,
        blue: 1,
        yellow: 1,
        purple: 1,
    };
}

export function pick_weighted_mana_color(
    weights: Record<board_game_mana_color_type, number>,
    rng: rng_definition,
): board_game_mana_color_type {
    let total = 0;
    for (const color of board_game_mana_colors) {
        total += Math.max(0, weights[color] ?? 0);
    }
    if (total <= 0) {
        return board_game_mana_colors[rng.generate_int(0, board_game_mana_colors.length - 1)];
    }
    let roll = rng.generate_int(0, total - 1);
    for (const color of board_game_mana_colors) {
        roll -= Math.max(0, weights[color] ?? 0);
        if (roll < 0) return color;
    }
    return board_game_mana_colors[board_game_mana_colors.length - 1];
}
