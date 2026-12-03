import type { rng_definition } from "../../02_engine/rng";
import type { explore_vital_color_type } from "../../01_types/explore/explore_vital_color";
import { explore_vital_colors } from "../../01_types/explore/explore_vital_color";

export type rolled_explore_tool_type = {
    item_id: string;
    name: string;
    size: number;
    vital_mods: Partial<Record<explore_vital_color_type, number>>;
    carry_weight?: number;
};

const color_stem: Record<explore_vital_color_type, readonly string[]> = {
    red: ["Ember", "Coal", "Spark"],
    green: ["Moss", "Thorn", "Vine"],
    yellow: ["Salt", "Brass", "Gleam"],
    blue: ["Cold", "Tide", "Frost"],
    purple: ["Ink", "Ash", "Dusk"],
};

const nouns = ["Shard", "Wrap", "Wick", "Nail", "Bead", "Hook", "Lens", "Coil", "Bit", "Pin"] as const;

const strap_names = ["Strap", "Belt", "Sling", "Loop", "Cinch"] as const;

function shuffle_colors(rng: rng_definition): explore_vital_color_type[] {
    const pool = [...explore_vital_colors];
    for (let i = pool.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const tmp = pool[i];
        pool[i] = pool[j];
        pool[j] = tmp;
    }
    return pool;
}

function add_mod(mods: Partial<Record<explore_vital_color_type, number>>, color: explore_vital_color_type, amount: number): void {
    mods[color] = (mods[color] ?? 0) + amount;
}

function distribute_budget(rng: rng_definition, count: number, budget: number, max_each: number): number[] {
    const parts = Array.from({ length: count }, () => 1);
    let left = budget - count;
    while (left > 0) {
        const open: number[] = [];
        for (let i = 0; i < count; i++) {
            if (parts[i]! < max_each) open.push(i);
        }
        if (open.length === 0) break;
        parts[open[rng.generate_int(0, open.length - 1)]!]! += 1;
        left -= 1;
    }
    return parts;
}

function assign_sides(
    plus_colors: explore_vital_color_type[],
    minus_colors: explore_vital_color_type[],
    plus_parts: number[],
    minus_parts: number[],
): Partial<Record<explore_vital_color_type, number>> {
    const mods: Partial<Record<explore_vital_color_type, number>> = {};
    for (let i = 0; i < plus_colors.length; i++) {
        add_mod(mods, plus_colors[i]!, plus_parts[i] ?? 1);
    }
    for (let i = 0; i < minus_colors.length; i++) {
        add_mod(mods, minus_colors[i]!, -(minus_parts[i] ?? 1));
    }
    let net = 0;
    for (const color of explore_vital_colors) net += mods[color] ?? 0;
    if (net !== 0 && plus_colors[0]) add_mod(mods, plus_colors[0], -net);
    return mods;
}

function roll_weight_one_mods(rng: rng_definition): Partial<Record<explore_vital_color_type, number>> {
    const colors = shuffle_colors(rng);
    const color_count = rng.generate_int(4, 5);
    const four_way = rng.generate_int(0, 4);
    const plus_count = color_count === 5 ? rng.generate_int(2, 3) : four_way === 0 ? 1 : four_way === 4 ? 3 : 2;
    const minus_count = color_count - plus_count;
    const plus_colors = colors.slice(0, plus_count);
    const minus_colors = colors.slice(plus_count, color_count);
    const max_each = 3;
    const min_budget = Math.max(plus_count, minus_count);
    const spike_floor = plus_count === minus_count ? min_budget + 1 : min_budget;
    const max_budget = Math.min(plus_count * max_each, minus_count * max_each);
    const span = Math.max(0, max_budget - spike_floor);
    const lean = Math.ceil(span / 2);
    const budget = Math.min(max_budget, spike_floor + rng.generate_int(lean, span));
    return assign_sides(
        plus_colors,
        minus_colors,
        distribute_budget(rng, plus_count, budget, max_each),
        distribute_budget(rng, minus_count, budget, max_each),
    );
}

function roll_weight_two_mods(rng: rng_definition): Partial<Record<explore_vital_color_type, number>> {
    const colors = shuffle_colors(rng);
    if (rng.generate_int(0, 1) === 0) {
        const mag = rng.generate_int(0, 4) === 0 ? 2 : 1;
        return { [colors[0]!]: mag, [colors[1]!]: -mag };
    }
    if (rng.generate_int(0, 1) === 0) {
        return {
            [colors[0]!]: 2,
            [colors[1]!]: -1,
            [colors[2]!]: -1,
        };
    }
    return {
        [colors[0]!]: 1,
        [colors[1]!]: 1,
        [colors[2]!]: -2,
    };
}

function roll_key_mods(rng: rng_definition, weight: number): Partial<Record<explore_vital_color_type, number>> {
    return weight <= 1 ? roll_weight_one_mods(rng) : roll_weight_two_mods(rng);
}

export function roll_explore_tool(rng: rng_definition, index: number): rolled_explore_tool_type {
    const strap_roll = rng.generate_int(0, 7) === 0 || index === 7;
    if (strap_roll) {
        const tax = shuffle_colors(rng)[0]!;
        return {
            item_id: `tool_${index}`,
            name: strap_names[rng.generate_int(0, strap_names.length - 1)]!,
            size: 1,
            vital_mods: { [tax]: -1 },
            carry_weight: 1,
        };
    }
    const weight = rng.generate_int(0, 9) < 7 ? 1 : 2;
    const mods = roll_key_mods(rng, weight);
    const plus_color = explore_vital_colors.find((color) => (mods[color] ?? 0) > 0) ?? "red";
    const stems = color_stem[plus_color];
    const name = `${stems[rng.generate_int(0, stems.length - 1)]} ${nouns[rng.generate_int(0, nouns.length - 1)]}`;
    return {
        item_id: `tool_${index}`,
        name,
        size: weight,
        vital_mods: mods,
    };
}
