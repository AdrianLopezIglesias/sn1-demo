import type { desire_knob_type } from "../../01_types/rts2/desire_knob";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_skill_definition_type } from "../../01_types/rts2/rts2_skill";
import { desire_knob_hunger } from "./rts2_desire_knobs";
import { ingredient_unit_shares, weighted_amounts } from "./rts2_need_floor";

// How a worker decides what she wants and what she makes, in one walk.
// Her needs are only the things she consumes (sun, coffee drinks, sassy, cake, remedy...).
// Every unit of a need has its own worth, read from its curve, and the most valuable unit goes first.
// A unit is answered by her bag, by a drink already brewing, or by a recipe she knows.
// A recipe whose ingredients are all in her bag can start now and holds them.
// A recipe that cannot start holds nothing: its missing ingredients become wants, each at its share of the recipe's worth
// (all of a batch's ingredients together are worth 70% of what it makes, see ingredient_unit_shares).
// So a ready sassy beats a trip for the fun to make one, and a stuck remedy never blocks a coffee.

const max_plan_depth = 4;


export type item_counts_type = Partial<Record<rts2_resource_id_type, number>>;

// One thing she consumes: how loud it is (importance), how much she uses in one need window (too_little),
// and her genetic weights on that amount and on what she keeps (missing counts as 1).
// With enough given, too_little and enough are her birth knob's amounts and are used as they are;
// without it, they are worked out here from too_little, her weights and her banking.
export type need_type = {
    resource_id: rts2_resource_id_type;
    importance: number;
    too_little: number;
    enough?: number;
    too_little_weight?: number;
    enough_weight?: number;
};

export type needs_input_type = {
    needs: readonly need_type[];
    held: item_counts_type;
    // How many need windows she likes to keep on hand. Her "enough" is too_little times banking, bent by her enough weight.
    banking: number;
    // What she knows how to make. For an item with several recipes, the first one is used.
    recipes: readonly rts2_skill_definition_type[];
    // Outputs already brewing in her threads.
    brewing?: item_counts_type;
    // Ingredients her crafter supplies by itself, never taken from her bag.
    provided?: readonly rts2_resource_id_type[];
    // Her chance that one attempt of each recipe works. Missing means 1: it always works.
    success?: Partial<Record<rts2_skill_definition_type["id"], number>>;
};

// How much she wants one more of an item, and how many she is missing.
export type item_priority_type = {
    resource_id: rts2_resource_id_type;
    priority: number;
    missing: number;
};

export type ready_craft_type = {
    skill_id: rts2_skill_definition_type["id"];
    worth: number;
    claims: item_counts_type;
};

export type needs_plan_type = {
    // Most wanted first.
    priorities: item_priority_type[];
    // Crafts that can start now, most valuable first.
    crafts: ready_craft_type[];
    // Bag units the ready crafts hold, by item.
    claimed: item_counts_type;
};

type found_type = "bag" | "later" | "missing";

function count_of(counts: item_counts_type, resource_id: rts2_resource_id_type): number {
    return counts[resource_id] ?? 0;
}

function add_count(counts: item_counts_type, resource_id: rts2_resource_id_type, amount: number): void {
    counts[resource_id] = count_of(counts, resource_id) + amount;
}

function round_to_hundredths(value: number): number {
    return Math.round(value * 100) / 100;
}

function recipes_by_output(recipes: readonly rts2_skill_definition_type[]): Map<rts2_resource_id_type, rts2_skill_definition_type> {
    const builders = new Map<rts2_resource_id_type, rts2_skill_definition_type>();
    for (const recipe of recipes) {
        const output_id = recipe.recipe.output.resource_id;
        if (!builders.has(output_id)) {
            builders.set(output_id, recipe);
        }
    }
    return builders;
}

type demand_type = { resource_id: rts2_resource_id_type; worth: number };

// Her knob for one need: her birth knob's amounts when the need carries them, otherwise worked out from her banking.
function knob_of(need: need_type, banking: number): desire_knob_type {
    if (need.enough !== undefined) {
        return { ...need, too_little: need.too_little, enough: need.enough };
    }
    return { ...need, ...weighted_amounts(need, need.too_little, banking) };
}

// Every unit she wants of every need, most valuable first. Equal worth keeps the order of her needs.
function build_need_units(needs: readonly need_type[], banking: number): demand_type[] {
    const units: demand_type[] = [];
    for (const need of needs) {
        const knob = knob_of(need, banking);
        for (let held = 0; held < knob.enough; held = held + 1) {
            const worth = round_to_hundredths(desire_knob_hunger(knob, held));
            if (worth > 0) {
                units.push({ resource_id: need.resource_id, worth });
            }
        }
    }
    // Array sort is stable, so ties keep their listed order.
    return units.sort((a, b) => b.worth - a.worth);
}

// The list depends only on her needs and her banking, never on her bag, and runs to thousands of units,
// so each list is kept by what it was made from and handed out again. Callers only read it.
const need_units_cache = new Map<string, demand_type[]>();
const need_units_cache_max = 512;

function need_units_key(needs: readonly need_type[], banking: number): string {
    let key = String(banking);
    for (const need of needs) {
        key = key + "|" + need.resource_id + "," + need.importance + "," + need.too_little + "," + need.enough + "," + need.too_little_weight + "," + need.enough_weight;
    }
    return key;
}

function need_units(needs: readonly need_type[], banking: number): readonly demand_type[] {
    const key = need_units_key(needs, banking);
    const cached = need_units_cache.get(key);
    if (cached !== undefined) {
        return cached;
    }
    if (need_units_cache.size >= need_units_cache_max) {
        need_units_cache.clear();
    }
    const units = build_need_units(needs, banking);
    need_units_cache.set(key, units);
    return units;
}

// What one unit of an input is worth to her, to put at risk in a craft that may fail.
// Something she consumes: her hunger for the unit she would give up (surplus is worth nothing).
// A pure ingredient (a bean, a mug, hot water) costs nothing here: she has no other use for it than her recipes,
// and the plan already gives each unit to its most valuable recipe first. Its worth is already inside the crafted good.
function input_unit_worth(input: needs_input_type, resource_id: rts2_resource_id_type): number {
    const held = count_of(input.held, resource_id);
    const need = input.needs.find((entry) => entry.resource_id === resource_id);
    if (need === undefined) {
        return 0;
    }
    const knob = knob_of(need, input.banking);
    return desire_knob_hunger(knob, Math.max(0, held - 1));
}

// A recipe that may fail starts only when what it makes, times her chance, beats what its inputs are worth to her.
// A recipe that always works is not checked: the plan already gives each bag unit to its most valuable use first.
function risk_is_worth_it(input: needs_input_type, skill_id: rts2_skill_definition_type["id"], worth: number, taken: readonly rts2_resource_id_type[]): boolean {
    const chance = input.success?.[skill_id] ?? 1;
    if (chance >= 1) {
        return true;
    }
    let cost = 0;
    for (const id of taken) {
        cost = cost + input_unit_worth(input, id);
    }
    return worth * chance > cost;
}

export function needs_plan(input: needs_input_type): needs_plan_type {
    const pool: item_counts_type = { ...input.held };
    const coming: item_counts_type = { ...(input.brewing ?? {}) };
    const provided = input.provided ?? [];
    const builders = recipes_by_output(input.recipes);
    const wants = new Map<rts2_resource_id_type, item_priority_type>();
    const plan: needs_plan_type = { priorities: [], crafts: [], claimed: {} };

    function want(resource_id: rts2_resource_id_type, worth: number): void {
        const listed = wants.get(resource_id);
        if (listed === undefined) {
            wants.set(resource_id, { resource_id, priority: worth, missing: 1 });
            return;
        }
        listed.priority = Math.max(listed.priority, worth);
        listed.missing = listed.missing + 1;
    }

    // Finds one unit of an item for a demand of this worth.
    // "bag": taken from her bag now. "later": brewing, or a craft that starts now will make it. "missing": she must go get it.
    function find(resource_id: rts2_resource_id_type, worth: number, depth: number): found_type {
        if (count_of(pool, resource_id) >= 1) {
            add_count(pool, resource_id, -1);
            return "bag";
        }
        if (count_of(coming, resource_id) >= 1) {
            add_count(coming, resource_id, -1);
            return "later";
        }
        const recipe = builders.get(resource_id);
        if (recipe !== undefined && depth < max_plan_depth) {
            const taken: rts2_resource_id_type[] = [];
            const shares = ingredient_unit_shares(recipe);
            let all_in_bag = true;
            for (const [id, amount] of Object.entries(recipe.recipe.inputs)) {
                const input_id = id as rts2_resource_id_type;
                if (amount === undefined || provided.includes(input_id)) {
                    continue;
                }
                for (let unit = 0; unit < amount; unit = unit + 1) {
                    const found = find(input_id, round_to_hundredths(worth * (shares.get(input_id) ?? 0)), depth + 1);
                    if (found === "bag") {
                        taken.push(input_id);
                    } else {
                        all_in_bag = false;
                    }
                }
            }
            if (all_in_bag && risk_is_worth_it(input, recipe.id, worth, taken)) {
                const claims: item_counts_type = {};
                for (const id of taken) {
                    add_count(claims, id, 1);
                    add_count(plan.claimed, id, 1);
                }
                plan.crafts.push({ skill_id: recipe.id, worth, claims });
                add_count(coming, resource_id, recipe.recipe.output.amount - 1);
                return "later";
            }
            // It cannot start (or is not worth the risk), so it holds nothing: the units go back to her bag for the next demand.
            for (const id of taken) {
                add_count(pool, id, 1);
            }
        }
        // She may still find the item itself somewhere (hot water at a heater), so it is wanted too.
        want(resource_id, worth);
        return "missing";
    }

    for (const unit of need_units(input.needs, input.banking)) {
        find(unit.resource_id, unit.worth, 0);
    }
    plan.priorities = [...wants.values()].sort((a, b) => b.priority - a.priority);
    return plan;
}

// What she wants, most wanted first, with how many she is missing of each.
export function item_priorities(input: needs_input_type): item_priority_type[] {
    return needs_plan(input).priorities;
}

// The most valuable craft she can start right now, or null.
export function craft_now(input: needs_input_type): rts2_skill_definition_type["id"] | null {
    return needs_plan(input).crafts[0]?.skill_id ?? null;
}
