import type { entity_type } from "../../01_types/entity";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_skill_definition_type } from "../../01_types/rts2/rts2_skill";
import { rts2_skill_catalog } from "../../07_data/skills/skill_catalog";
import { share_giving_cost_minimum, share_giving_cost_per_priority } from "../../07_data/identities/share";
import { is } from "../sn1/is";

// The recipe that makes each crafted resource. A resource no skill makes is raw (tier 1).
function recipes_by_output(): Map<rts2_resource_id_type, rts2_skill_definition_type[]> {
    const map = new Map<rts2_resource_id_type, rts2_skill_definition_type[]>();
    for (const skill of Object.values(rts2_skill_catalog)) {
        const output_id = skill.recipe.output.resource_id;
        map.set(output_id, [...(map.get(output_id) ?? []), skill]);
    }
    return map;
}

const recipes = recipes_by_output();

// Her own priority for a resource: the importance of her knob for it, or 0 without one.
function own_priority(entity: entity_type, resource_id: rts2_resource_id_type): number {
    const knobs = entity.components.desire_knobs?.knobs ?? [];
    const knob = knobs.find((candidate) => is(candidate.resource_id, "equal_to", resource_id));
    return Math.max(0, knob?.importance ?? 0);
}

// What one unit is worth to her, in her own priorities.
// A raw resource is worth its priority.
// A crafted one is worth the sum of its ingredients' worth (times how many each recipe needs), per unit made.
// When several skills make it, the cheapest recipe counts.
export function priority_worth(
    entity: entity_type,
    resource_id: rts2_resource_id_type,
    visiting: ReadonlySet<rts2_resource_id_type> = new Set(),
): number {
    const makers = recipes.get(resource_id);
    const is_raw = makers === undefined;
    const loops_back = visiting.has(resource_id);
    if (is_raw || loops_back) {
        return own_priority(entity, resource_id);
    }
    const next_visiting = new Set(visiting).add(resource_id);
    let cheapest = Number.POSITIVE_INFINITY;
    for (const skill of makers!) {
        let total = 0;
        for (const [ingredient_id, amount] of Object.entries(skill.recipe.inputs)) {
            total = total + (amount ?? 0) * priority_worth(entity, ingredient_id as rts2_resource_id_type, next_visiting);
        }
        cheapest = Math.min(cheapest, total / Math.max(1, skill.recipe.output.amount));
    }
    return cheapest;
}

// The least a unit she gives away costs her: its worth scaled down, and never below the minimum.
export function share_giving_cost(entity: entity_type, resource_id: rts2_resource_id_type): number {
    const scaled = priority_worth(entity, resource_id) * share_giving_cost_per_priority;
    return Math.max(share_giving_cost_minimum, scaled);
}
