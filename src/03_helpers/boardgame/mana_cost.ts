import type { board_game_mana_color_type, board_game_mana_cost_type } from "../../01_types/boardgame/board_game_combat_types";
import type { rng_definition } from "../../02_engine/rng";
import { sim_config } from "../../../sim_config";
import { board_game_mana_colors } from "./mana_colors";

export function can_pay_board_game_mana(mana: Record<board_game_mana_color_type, number>, cost: board_game_mana_cost_type): boolean {
    let reserved = 0;
    for (const color of board_game_mana_colors) {
        const need = cost[color] ?? 0;
        if (mana[color] < need) return false;
        reserved += need;
    }
    const total = board_game_mana_colors.reduce((sum, color) => sum + mana[color], 0);
    return total - reserved >= (cost.any ?? 0);
}

export function pay_board_game_mana(
    mana: Record<board_game_mana_color_type, number>,
    cost: board_game_mana_cost_type,
    rng: rng_definition,
): Record<board_game_mana_color_type, number> {
    const spent: Record<board_game_mana_color_type, number> = {
        red: 0,
        green: 0,
        blue: 0,
        yellow: 0,
        purple: 0,
    };
    for (const color of board_game_mana_colors) {
        const need = cost[color] ?? 0;
        const take = Math.min(mana[color], need);
        mana[color] -= take;
        spent[color] += take;
    }
    let any_left = cost.any ?? 0;
    while (any_left > 0) {
        const bag = board_game_mana_colors.filter((color) => mana[color] > 0);
        if (bag.length === 0) break;
        const pick = bag[rng.generate_int(0, bag.length - 1)];
        mana[pick] -= 1;
        spent[pick] += 1;
        any_left -= 1;
    }
    return spent;
}

export function flatten_spent_mana(spent: Record<board_game_mana_color_type, number>): board_game_mana_color_type[] {
    const chips: board_game_mana_color_type[] = [];
    for (const color of board_game_mana_colors) {
        for (let i = 0; i < spent[color]; i++) chips.push(color);
    }
    return chips;
}

export function format_board_game_mana_cost(cost: board_game_mana_cost_type): string {
    const parts: string[] = [];
    const marks: Record<board_game_mana_color_type, string> = {
        red: "R",
        green: "G",
        blue: "B",
        yellow: "Y",
        purple: "P",
    };
    for (const color of board_game_mana_colors) {
        const n = cost[color];
        if (n && n > 0) parts.push(`${n}${marks[color]}`);
    }
    if (cost.any && cost.any > 0) parts.push(`${cost.any}*`);
    return parts.join(",");
}

export function board_game_mana_held(mana: Record<board_game_mana_color_type, number>): number {
    return board_game_mana_colors.reduce((sum, color) => sum + mana[color], 0);
}

export function champion_mana_cap(): number {
    if (sim_config.mode === "boardgame-003") {
        return sim_config.boardgame003?.champion_mana_cap ?? 6;
    }
    return sim_config.boardgame.champion_mana_cap ?? 6;
}

export function is_champion_mana_full(mana: Record<board_game_mana_color_type, number>): boolean {
    return board_game_mana_held(mana) >= champion_mana_cap();
}

export function format_board_game_mana_bank(mana: Record<board_game_mana_color_type, number>): string {
    const parts: string[] = [];
    const marks: Record<board_game_mana_color_type, string> = {
        red: "R",
        green: "G",
        blue: "B",
        yellow: "Y",
        purple: "P",
    };
    for (const color of board_game_mana_colors) {
        const n = mana[color];
        if (n > 0) parts.push(`${n}${marks[color]}`);
    }
    return parts.length > 0 ? parts.join(" ") : "0";
}
