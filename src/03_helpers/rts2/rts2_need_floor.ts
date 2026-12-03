import type { desire_importance_type, desire_knob_type } from "../../01_types/rts2/desire_knob";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import type { rts2_sex_type } from "../../01_types/rts2/mate";
import type { rts2_skill_definition_type } from "../../01_types/rts2/rts2_skill";
import {
    event_need_floor,
    inherent_importance_shares,
    need_points_total,
    craft_ingredient_share,
    craft_reference_success,
    need_tree_max_depth,
    need_week_hours,
    need_window_hours,
    unbuilt_resources,
} from "../../07_data/identities/need_floor";
import { get_rts2_skill, innate_skills_for, rts2_craft_skill_ids, rts2_crafting_identities, rts2_skill_catalog } from "../../07_data/skills/skill_catalog";
import { get_rts2_upkeep, upkeeps_for } from "../../07_data/upkeeps/upkeep_catalog";
import { missing_knob_weight } from "../../07_data/identities/genetics";

export type need_table_type = Map<rts2_resource_id_type, number>;

// The recipe that builds each resource, by output: every learnable skill, plus her innate ones.
// It is the same for every worker of an identity and sex, whatever she has learned,
// so her knob amounts (set at birth) do not depend on her luck with recipes.
function own_recipes(identity: identity_id_type, sex: rts2_sex_type | null): Map<rts2_resource_id_type, rts2_skill_definition_type> {
    const recipes = new Map<rts2_resource_id_type, rts2_skill_definition_type>();
    const crafts = rts2_crafting_identities.includes(identity);
    const skill_ids = crafts ? [...rts2_craft_skill_ids, ...innate_skills_for(identity, sex)] : [];
    for (const skill_id of skill_ids) {
        const skill = get_rts2_skill(skill_id);
        if (skill === undefined) continue;
        const output_id = skill.recipe.output.resource_id;
        if (unbuilt_resources.includes(output_id)) continue;
        if (recipes.has(output_id)) continue;
        recipes.set(output_id, skill);
    }
    return recipes;
}

// Adds `amount` of a resource, then the ingredients she needs to build that amount, all the way down.
function add_need(
    table: need_table_type,
    recipes: ReadonlyMap<rts2_resource_id_type, rts2_skill_definition_type>,
    resource_id: rts2_resource_id_type,
    amount: number,
    depth: number,
): void {
    table.set(resource_id, (table.get(resource_id) ?? 0) + amount);
    const skill = recipes.get(resource_id);
    if (skill === undefined || depth >= need_tree_max_depth) return;
    const batches = Math.ceil(amount / skill.recipe.output.amount);
    for (const [input_id, per_batch] of Object.entries(skill.recipe.inputs)) {
        if (per_batch === undefined) continue;
        add_need(table, recipes, input_id as rts2_resource_id_type, batches * per_batch, depth + 1);
    }
}

// What a worker of this identity and sex uses in one need window:
// every upkeep at its rate, every event floor she carries a knob for, and the recipes behind them.
export function need_table(
    identity: identity_id_type,
    sex: rts2_sex_type | null,
    carried_resource_ids: readonly rts2_resource_id_type[],
): need_table_type {
    const table: need_table_type = new Map();
    const recipes = own_recipes(identity, sex);
    for (const upkeep_id of upkeeps_for(identity)) {
        const upkeep = get_rts2_upkeep(upkeep_id);
        if (upkeep === undefined) continue;
        const payments = Math.ceil(need_window_hours / Math.max(1, upkeep.period_hours));
        add_need(table, recipes, upkeep.resource_id, payments * upkeep.amount, 0);
    }
    for (const resource_id of carried_resource_ids) {
        const floor = event_need_floor[resource_id];
        if (floor === undefined) continue;
        add_need(table, recipes, resource_id, floor, 0);
    }
    return table;
}

// What she consumes herself in one need window: every upkeep at its rate, and every event floor she carries a knob for.
// Unlike need_table, recipes are not followed: the needs plan pushes worth down onto ingredients itself.
export function direct_need_table(identity: identity_id_type, carried_resource_ids: readonly rts2_resource_id_type[]): need_table_type {
    const table: need_table_type = new Map();
    for (const upkeep_id of upkeeps_for(identity)) {
        const upkeep = get_rts2_upkeep(upkeep_id);
        if (upkeep === undefined) continue;
        const payments = Math.ceil(need_window_hours / Math.max(1, upkeep.period_hours));
        table.set(upkeep.resource_id, (table.get(upkeep.resource_id) ?? 0) + payments * upkeep.amount);
    }
    for (const resource_id of carried_resource_ids) {
        const floor = event_need_floor[resource_id];
        if (floor === undefined) continue;
        table.set(resource_id, (table.get(resource_id) ?? 0) + floor);
    }
    return table;
}

// Her amounts for one need: too_little is the math's `need` per window, bent by her too_little weight.
// enough is that too_little times her banking, and her enough weight bends that step (banking * enough_weight).
// Both round up, and enough never drops below too_little.
export function weighted_amounts(gene: desire_importance_type, need: number, banking_value: number): { too_little: number; enough: number } {
    const base = Math.max(0, need);
    const too_little_weight = gene.too_little_weight ?? missing_knob_weight;
    const enough_weight = gene.enough_weight ?? missing_knob_weight;
    const too_little = Math.ceil(base * too_little_weight);
    const enough = Math.max(too_little, Math.ceil(too_little * banking_value * enough_weight));
    return { too_little, enough };
}

// Her knob: her genes, plus the amounts her needs, banking and weights work out to.
export function need_knob(gene: desire_importance_type, need: number, banking_value: number): desire_knob_type {
    return { ...gene, ...weighted_amounts(gene, need, banking_value) };
}

export function need_knobs(
    importances: readonly desire_importance_type[],
    identity: identity_id_type,
    sex: rts2_sex_type | null,
    banking_value: number,
): desire_knob_type[] {
    const table = need_table(
        identity,
        sex,
        importances.map((entry) => entry.resource_id),
    );
    return importances.map((entry) => need_knob(entry, table.get(entry.resource_id) ?? 0, banking_value));
}

// ---------- her week ----------

// The recipes she knows, by what they make (the first one listed for each good).
function known_recipes(skill_ids: readonly string[]): Map<rts2_resource_id_type, rts2_skill_definition_type> {
    const recipes = new Map<rts2_resource_id_type, rts2_skill_definition_type>();
    for (const skill_id of skill_ids) {
        const skill = get_rts2_skill(skill_id);
        if (skill === undefined) continue;
        const output_id = skill.recipe.output.resource_id;
        if (unbuilt_resources.includes(output_id) || recipes.has(output_id)) continue;
        recipes.set(output_id, skill);
    }
    return recipes;
}

// What a week uses with these recipes: every upkeep at its rate, every event floor she carries a knob for,
// and the ingredients of everything the recipes make for those needs, all the way down.
function week_table_with(
    identity: identity_id_type,
    recipes: ReadonlyMap<rts2_resource_id_type, rts2_skill_definition_type>,
    carried_resource_ids: readonly rts2_resource_id_type[],
): need_table_type {
    const table: need_table_type = new Map();
    for (const upkeep_id of upkeeps_for(identity)) {
        const upkeep = get_rts2_upkeep(upkeep_id);
        if (upkeep === undefined) continue;
        const payments = Math.ceil(need_week_hours / Math.max(1, upkeep.period_hours));
        add_need(table, recipes, upkeep.resource_id, payments * upkeep.amount, 0);
    }
    for (const resource_id of carried_resource_ids) {
        const floor = event_need_floor[resource_id];
        if (floor === undefined) continue;
        add_need(table, recipes, resource_id, floor, 0);
    }
    return table;
}

// What she uses in one week, with the recipes she knows.
export function weekly_need_table(
    identity: identity_id_type,
    skill_ids: readonly string[],
    carried_resource_ids: readonly rts2_resource_id_type[],
): need_table_type {
    return week_table_with(identity, known_recipes(skill_ids), carried_resource_ids);
}

// How many goods one unit is worth: 1 for a raw good; for a crafted one, the goods inside its ingredients
// (per unit made, through the first recipe that makes it, all the way down), divided by craft_ingredient_share,
// so the ingredients are always worth less than what they make.
export function goods_inside(
    resource_id: rts2_resource_id_type,
    recipes: ReadonlyMap<rts2_resource_id_type, rts2_skill_definition_type>,
    depth: number = 0,
    step_share: number = craft_ingredient_share,
): number {
    const skill = recipes.get(resource_id);
    if (skill === undefined || depth >= need_tree_max_depth) return 1;
    let inside = 0;
    for (const [input_id, per_batch] of Object.entries(skill.recipe.inputs)) {
        if (per_batch === undefined) continue;
        inside = inside + per_batch * goods_inside(input_id as rts2_resource_id_type, recipes, depth + 1, step_share);
    }
    return inside / Math.max(1, skill.recipe.output.amount) / step_share;
}

// Every recipe in the game, by what it makes (the first one listed for each good). Worked out once.
let every_recipe_cache: Map<rts2_resource_id_type, rts2_skill_definition_type> | null = null;
function every_recipe(): Map<rts2_resource_id_type, rts2_skill_definition_type> {
    if (every_recipe_cache === null) {
        every_recipe_cache = new Map();
        for (const skill of Object.values(rts2_skill_catalog)) {
            const output_id = skill.recipe.output.resource_id;
            if (!every_recipe_cache.has(output_id)) every_recipe_cache.set(output_id, skill);
        }
    }
    return every_recipe_cache;
}

// What one unit of each ingredient of a recipe is worth, as a share of one unit of what it makes.
// All the ingredients of one batch together are worth craft_ingredient_share of the batch's output,
// split by how many goods each one holds: in a coffee, the hot water (2.86) counts more than the bean or the mug (1 each).
export function ingredient_unit_shares(skill: rts2_skill_definition_type): Map<rts2_resource_id_type, number> {
    const recipes = every_recipe();
    let total = 0;
    for (const [input_id, per_batch] of Object.entries(skill.recipe.inputs)) {
        if (per_batch === undefined) continue;
        total = total + per_batch * goods_inside(input_id as rts2_resource_id_type, recipes);
    }
    const shares = new Map<rts2_resource_id_type, number>();
    for (const [input_id] of Object.entries(skill.recipe.inputs)) {
        const inside = goods_inside(input_id as rts2_resource_id_type, recipes);
        shares.set(input_id as rts2_resource_id_type, total > 0 ? (craft_ingredient_share * skill.recipe.output.amount * inside) / total : 0);
    }
    return shares;
}

// How much more a good is worth in trade than in her needs, once failed attempts are counted
// (craft_reference_success at every step of its recipe). 1 for a raw good; about 2 for hot water, 3.2 for a coffee.
const trade_multiplier_cache = new Map<rts2_resource_id_type, number>();
export function craft_trade_multiplier(resource_id: rts2_resource_id_type): number {
    const cached = trade_multiplier_cache.get(resource_id);
    if (cached !== undefined) return cached;
    const recipes = every_recipe();
    const with_failures = goods_inside(resource_id, recipes, 0, craft_ingredient_share * craft_reference_success);
    const multiplier = with_failures / goods_inside(resource_id, recipes);
    trade_multiplier_cache.set(resource_id, multiplier);
    return multiplier;
}

// Importance for every good in a week table: shares equal to its weekly quantity times the goods inside one unit
// (plus its inherent shares), with need_points_total points spread over all the shares.
// Goods inside are counted with every recipe (`every_recipes`), so a coffee is worth what it holds even to a worker who can't brew it.
function week_importances(
    table: need_table_type,
    resource_ids: readonly rts2_resource_id_type[],
    every_recipes: ReadonlyMap<rts2_resource_id_type, rts2_skill_definition_type>,
): Map<rts2_resource_id_type, number> {
    const shares = new Map<rts2_resource_id_type, number>();
    let total = 0;
    for (const resource_id of resource_ids) {
        const weekly = table.get(resource_id) ?? 0;
        const share = weekly > 0 ? weekly * goods_inside(resource_id, every_recipes) + (inherent_importance_shares[resource_id] ?? 0) : 0;
        shares.set(resource_id, share);
        total = total + share;
    }
    const importances = new Map<rts2_resource_id_type, number>();
    for (const [resource_id, share] of shares) {
        importances.set(resource_id, total > 0 ? Math.round(((need_points_total * share) / total) * 100) / 100 : 0);
    }
    return importances;
}

// Her knobs from her week. A good her own week needs (with the recipes she knows) gets its importance from her week:
// her too little is the weekly quantity, her enough is that times her banking.
// Any other good (one she can only make for others, or one she has no use for) gets all zeros:
// it has no importance of her own, and trading it goes by what she has heard it is worth (see request_price in rts2_share).
export function week_knobs(
    resource_ids: readonly rts2_resource_id_type[],
    identity: identity_id_type,
    sex: rts2_sex_type | null,
    skill_ids: readonly string[],
    banking_value: number,
): desire_knob_type[] {
    const own_table = weekly_need_table(identity, skill_ids, resource_ids);
    const own_importance = week_importances(own_table, resource_ids, own_recipes(identity, sex));
    return resource_ids.map((resource_id) => {
        const too_little = own_table.get(resource_id) ?? 0;
        const importance = too_little > 0 ? (own_importance.get(resource_id) ?? 0) : 0;
        const enough = Math.max(too_little, Math.ceil(too_little * banking_value));
        return { resource_id, importance, too_little, enough };
    });
}
