// The worth of her next unit of one good, from plain numbers only.
// Every reason she has for the good gives a list of what each unit would be worth to her.
// Her units go to their best uses first, one at a time: her price is the use her next unit would fill.

// Each unit of one use is worth this much of the one before.
export const unit_worth_decay = 0.7;
// All the ingredients of one batch together are worth this share of what it makes; the rest is her margin for the work.
export const ingredients_share = 0.7;
// A craft stops wanting more once a batch is worth less than this share of her first batch.
export const craft_min_fraction = 0.1;
// A missing part is worth at least this share of its full part, however far she is from the batch.
export const far_from_craft_share = 0.5;
// A middleman offers this share of what she heard others ask, for at most this many units.
export const middleman_share = 0.5;
export const middleman_stack = 2;

export type craft_input_type = { output_worth: number; success_chance: number; part: number; per_batch: number; ready: number };

export type price_input_type = {
    held: number;
    // Eating: how many she eats a week, and what the first one is worth to her.
    eats_per_week: number;
    eat_first_worth: number;
    // Crafting: for each recipe that uses this good, what her next unit of the result is worth (this same function,
    // called for the result), her chance to make it, one unit's part of the batch's ingredients by the goods inside them
    // (flour in dough: 1 of 4 → 0.25), how many of it one batch takes (flour in dough: 2),
    // and ready: the part of the batch she already holds in its other ingredients.
    crafts: craft_input_type[];
    // Middleman: what she heard others ask for it, or null if she heard nothing.
    heard_price: number | null;
    // Fixed: a flat worth for every unit, 0 when there is none.
    fixed_worth: number;
};

// Eating: one unit per meal of her week, each worth unit_worth_decay of the one before.
function eat_units(input: price_input_type): number[] {
    return Array.from({ length: Math.max(0, input.eats_per_week) }, (_, index) => input.eat_first_worth * unit_worth_decay ** index);
}

// How much of its full part a unit is worth, by how complete the batch is once she has it:
// far_from_craft_share with nothing else in hand, the full part when it finishes the batch.
function closeness(complete_after: number): number {
    const complete = Math.min(1, Math.max(0, complete_after));
    return far_from_craft_share + (1 - far_from_craft_share) * complete;
}

// Crafting, one batch after another: each unit is worth the result's worth × her chance × the ingredients' share × its part,
// times how close it brings her to the batch (see closeness), so the second flour of a dough is worth more than the first.
// ready counts toward her first batch only. Each next batch is worth unit_worth_decay of the one before,
// down to craft_min_fraction of the first.
function craft_units(craft: craft_input_type): number[] {
    const full_part = craft.output_worth * craft.success_chance * ingredients_share * craft.part;
    if (full_part <= 0 || craft.per_batch <= 0) return [];
    const units: number[] = [];
    for (let batch = 0, batch_worth = 1; batch_worth >= craft_min_fraction; batch++, batch_worth *= unit_worth_decay) {
        const ready = batch === 0 ? craft.ready : 0;
        for (let unit = 1; unit <= craft.per_batch; unit++) {
            units.push(full_part * closeness(ready + unit * craft.part) * batch_worth);
        }
    }
    return units;
}

// Middleman: middleman_share of what she heard, for middleman_stack units.
function middleman_units(input: price_input_type): number[] {
    if (input.heard_price === null || input.heard_price <= 0) return [];
    return Array.from({ length: middleman_stack }, () => input.heard_price! * middleman_share);
}

// Every unit she would want, in the order she would get them: each next unit goes to the use whose next unit is worth most.
// A use's own units stay in their order (the second flour of a dough comes after the first, even when it is worth more).
export function unit_worths(input: price_input_type): number[] {
    const uses = [eat_units(input), ...input.crafts.map((craft) => craft_units(craft)), middleman_units(input)];
    const next = uses.map(() => 0);
    const units: number[] = [];
    for (;;) {
        let best = -1;
        uses.forEach((use, index) => {
            const worth = use[next[index]!];
            if (worth !== undefined && (best < 0 || worth > uses[best]![next[best]!]!)) best = index;
        });
        if (best < 0) return units;
        units.push(uses[best]![next[best]!]!);
        next[best] = next[best]! + 1;
    }
}

// Her next unit is the one after the `held` she has. Fixed worth is a floor under every unit.
export function next_unit_worth(input: price_input_type): number {
    const units = unit_worths(input);
    return Math.max(units[Math.max(0, input.held)] ?? 0, input.fixed_worth);
}
