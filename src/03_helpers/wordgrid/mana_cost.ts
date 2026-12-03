import type { mana_color_type } from "../../01_types/wordgrid/word_grid_types";
import type { word_grid_mana_cost_type } from "../../01_types/wordgrid/word_grid_move_types";
import type { rng_definition } from "../../02_engine/rng";
import { mana_colors } from "./mana_colors";

export function can_pay_mana(mana: Record<mana_color_type, number>, cost: word_grid_mana_cost_type): boolean {
    let reserved = 0;
    for (const color of mana_colors) {
        const need = cost[color] ?? 0;
        if (mana[color] < need) return false;
        reserved += need;
    }
    const total = mana_colors.reduce((sum, color) => sum + mana[color], 0);
    return total - reserved >= (cost.any ?? 0);
}

export function empty_mana_bag(): Record<mana_color_type, number> {
    return {
        red: 0,
        green: 0,
        blue: 0,
        yellow: 0,
        purple: 0,
    };
}

export function pay_mana(
    mana: Record<mana_color_type, number>,
    cost: word_grid_mana_cost_type,
    rng: rng_definition,
): Record<mana_color_type, number> {
    const spent = empty_mana_bag();
    for (const color of mana_colors) {
        const need = cost[color] ?? 0;
        const take = Math.min(mana[color], need);
        mana[color] -= take;
        spent[color] += take;
    }
    let any_left = cost.any ?? 0;
    while (any_left > 0) {
        const bag = mana_colors.filter((color) => mana[color] > 0);
        if (bag.length === 0) break;
        const pick = bag[rng.generate_int(0, bag.length - 1)];
        mana[pick] -= 1;
        spent[pick] += 1;
        any_left -= 1;
    }
    return spent;
}

export function format_mana_cost(cost: word_grid_mana_cost_type): string {
    const parts: string[] = [];
    const marks: Record<mana_color_type, string> = {
        red: "R",
        green: "G",
        blue: "B",
        yellow: "Y",
        purple: "P",
    };
    for (const color of mana_colors) {
        const n = cost[color];
        if (n && n > 0) parts.push(`${n}${marks[color]}`);
    }
    if (cost.any && cost.any > 0) parts.push(`${cost.any}*`);
    return parts.join(" ");
}

export function take_random_mana(
    mana: Record<mana_color_type, number>,
    amount: number,
    rng: rng_definition,
): Record<mana_color_type, number> {
    const taken: Record<mana_color_type, number> = {
        red: 0,
        green: 0,
        blue: 0,
        yellow: 0,
        purple: 0,
    };
    let left = amount;
    while (left > 0) {
        const bag = mana_colors.filter((color) => mana[color] > 0);
        if (bag.length === 0) break;
        const pick = bag[rng.generate_int(0, bag.length - 1)];
        mana[pick] -= 1;
        taken[pick] += 1;
        left -= 1;
    }
    return taken;
}

export function add_mana_bag(mana: Record<mana_color_type, number>, bag: Record<mana_color_type, number>): void {
    for (const color of mana_colors) {
        mana[color] += bag[color];
    }
}

export function grant_random_mana(mana: Record<mana_color_type, number>, amount: number, rng: rng_definition): void {
    for (let i = 0; i < amount; i++) {
        const color = mana_colors[rng.generate_int(0, mana_colors.length - 1)];
        mana[color] += 1;
    }
}
