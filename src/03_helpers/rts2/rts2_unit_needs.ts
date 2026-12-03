import type { entity_type } from "../../01_types/entity";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_skill_definition_type } from "../../01_types/rts2/rts2_skill";
import { get_rts2_skill } from "../../07_data/skills/skill_catalog";
import { banking } from "./rts2_banking";
import { craft_success_chance } from "./rts2_mastery";
import { unit_knobs_for_identity } from "./rts2_desire_knobs";
import { direct_need_table } from "./rts2_need_floor";
import type { item_counts_type, need_type, needs_input_type } from "./rts2_needs_plan";
import { craft_trade_multiplier } from "./rts2_need_floor";
import { market_price } from "./rts2_heard_price";
import { share_business_stock } from "../../07_data/identities/share";
import { desire_curve_exponent } from "../../07_data/identities/self_desire_knobs";

// Her little businesses: each good a recipe of hers makes, once she has heard someone who uses it ask for it.
// A maker is a seller too: a good she also consumes is a business as well, on top of her own need for it.
// It becomes a need of share_business_stock units. Her first unit is worth what she has heard the good is worth
// (in need terms, so the trade multiplier is taken back out), and each one after is worth less, along the usual need curve:
// importance = price × stock ^ desire_curve_exponent makes the first unit exactly the price; each next one is worth less, along the same curve.
// Its ingredients are then wanted like any recipe's, at their share of it, and she crafts it when they are in her bag.
export function business_needs(entity: entity_type, recipes: readonly rts2_skill_definition_type[]): need_type[] {
    const needs: need_type[] = [];
    for (const recipe of recipes) {
        const output_id = recipe.recipe.output.resource_id;
        if (needs.some((need) => need.resource_id === output_id)) {
            continue;
        }
        const heard = market_price(entity, output_id);
        if (heard === null || heard <= 0) {
            continue;
        }
        const first_unit = heard / craft_trade_multiplier(output_id);
        needs.push({
            resource_id: output_id,
            importance: first_unit * share_business_stock ** desire_curve_exponent,
            too_little: share_business_stock,
            enough: share_business_stock,
        });
    }
    return needs;
}

// Reads one worker into the needs plan's input: what she consumes (at her birth knob's amounts), what she holds,
// her banking, the recipes she knows (in this order) and what is brewing in her threads.
// Null for a unit with no identity: she has no needs of her own.
export function unit_needs_input(entity: entity_type, skill_ids: readonly string[]): needs_input_type | null {
    const identity = entity.components.rts2_duty?.identity;
    if (identity === undefined || identity === null) {
        return null;
    }
    // Her needs are what she consumes herself; pure ingredients are wanted only through the recipes that use them.
    // Each need is taken at her birth knob's amounts, as the dock shows them:
    // too_little counts the recipes behind it, and enough is that times her banking and her enough weight.
    const knobs = unit_knobs_for_identity(entity, identity);
    const consumed = direct_need_table(
        identity,
        knobs.map((knob) => knob.resource_id),
    );
    const needs: need_type[] = [];
    for (const knob of knobs) {
        const she_consumes_it = (consumed.get(knob.resource_id) ?? 0) > 0;
        if (she_consumes_it && knob.enough > 0) {
            needs.push({
                resource_id: knob.resource_id,
                importance: knob.importance,
                too_little: knob.too_little,
                enough: knob.enough,
                too_little_weight: knob.too_little_weight,
                enough_weight: knob.enough_weight,
            });
        }
    }
    const held: item_counts_type = {};
    for (const [id, amount] of Object.entries(entity.components.mana ?? {})) {
        if (typeof amount === "number") {
            held[id as rts2_resource_id_type] = amount;
        }
    }
    const recipes: rts2_skill_definition_type[] = [];
    const success: Partial<Record<rts2_skill_definition_type["id"], number>> = {};
    for (const skill_id of skill_ids) {
        const skill = get_rts2_skill(skill_id);
        if (skill !== undefined) {
            recipes.push(skill);
            success[skill.id] = craft_success_chance(entity, skill.id);
        }
    }
    const brewing: item_counts_type = {};
    for (const thread of entity.components.rts2_crafter?.threads ?? []) {
        const skill = thread.skill_id ? get_rts2_skill(thread.skill_id) : undefined;
        if (skill !== undefined) {
            const output = skill.recipe.output;
            brewing[output.resource_id] = (brewing[output.resource_id] ?? 0) + output.amount;
        }
    }
    needs.push(...business_needs(entity, recipes));
    return {
        needs,
        held,
        banking: banking(entity),
        recipes,
        brewing,
        provided: entity.components.rts2_crafter?.provides ?? [],
        success,
    };
}
