import type { entity_type } from "../../01_types/entity";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { share_unusable_priority_factor } from "../../07_data/identities/share";
import { get_rts2_upkeep, rts2_remedy, upkeeps_for } from "../../07_data/upkeeps/upkeep_catalog";
import { get_rts2_skill } from "../../07_data/skills/skill_catalog";
import { crafter_skill_ids } from "./rts2_crafter";
import { unit_identity } from "./rts2_duty";

// The goods she can use: what her needs consume, the remedy, and every ingredient of a recipe she knows
// whose result she can use, all the way down (flour makes dough, dough makes cake, cake feeds a need).
export function usable_resource_ids(entity: entity_type): Set<string> {
    const usable = new Set<string>();
    for (const upkeep_id of upkeeps_for(unit_identity(entity) ?? "civilian")) {
        const resource_id = get_rts2_upkeep(upkeep_id)?.resource_id;
        if (resource_id !== undefined) usable.add(resource_id);
    }
    usable.add(rts2_remedy.resource_id);
    const recipes = crafter_skill_ids(entity)
        .map((skill_id) => get_rts2_skill(skill_id)?.recipe)
        .filter((recipe) => recipe !== undefined);
    let grew = true;
    while (grew) {
        grew = false;
        for (const recipe of recipes) {
            if (!usable.has(recipe!.output.resource_id)) continue;
            for (const ingredient_id of Object.keys(recipe!.inputs)) {
                if (usable.has(ingredient_id)) continue;
                usable.add(ingredient_id);
                grew = true;
            }
        }
    }
    return usable;
}

// Her usable goods change only when her identity or skills do, so they are worked out once per set of skills.
// The check reads those straight from her components, without building a list or a key: it runs on every can_use.
type usable_cache_type = { identity: unknown; auto_skill_id: unknown; skills: unknown[]; usable: Set<string> };
const usable_cache = new WeakMap<entity_type, usable_cache_type>();

function listed_skills(entity: entity_type): readonly unknown[] {
    const skills = entity.components.rts2_skills?.skills;
    return Array.isArray(skills) ? skills : [];
}

function usable_inputs_unchanged(entity: entity_type, cached: usable_cache_type): boolean {
    if (cached.identity !== unit_identity(entity) || cached.auto_skill_id !== entity.components.rts2_crafter?.auto_skill_id) return false;
    const skills = listed_skills(entity);
    if (skills.length !== cached.skills.length) return false;
    for (let i = 0; i < skills.length; i++) {
        if (skills[i] !== cached.skills[i]) return false;
    }
    return true;
}

function cached_usable(entity: entity_type): Set<string> {
    const cached = usable_cache.get(entity);
    if (cached !== undefined && usable_inputs_unchanged(entity, cached)) return cached.usable;
    const usable = usable_resource_ids(entity);
    usable_cache.set(entity, {
        identity: unit_identity(entity),
        auto_skill_id: entity.components.rts2_crafter?.auto_skill_id,
        skills: [...listed_skills(entity)],
        usable,
    });
    return usable;
}

// True when she uses the good: she consumes it, or it goes into something she consumes through a recipe she knows.
export function can_use(entity: entity_type, resource_id: rts2_resource_id_type | string): boolean {
    return cached_usable(entity).has(resource_id);
}

// True when she really needs the good: she uses it, or it goes into a good she makes for others (one of her businesses).
// Her asks for it are real asks, heard and counted like a user's, and middlemen give it to her.
export function needs_for_work(entity: entity_type, resource_id: rts2_resource_id_type | string): boolean {
    if (can_use(entity, resource_id)) return true;
    for (const skill_id of crafter_skill_ids(entity)) {
        const recipe = get_rts2_skill(skill_id)?.recipe;
        if (recipe === undefined || can_use(entity, recipe.output.resource_id)) continue;
        if (recipe.inputs[resource_id as rts2_resource_id_type] !== undefined) return true;
    }
    return false;
}

// How much of a good's priority counts when she trades it, asking for it or giving it away:
// all of it when she can use it, share_unusable_priority_factor of it when she cannot.
export function trade_priority_factor(entity: entity_type, resource_id: rts2_resource_id_type | string): number {
    return cached_usable(entity).has(resource_id) ? 1 : share_unusable_priority_factor;
}
