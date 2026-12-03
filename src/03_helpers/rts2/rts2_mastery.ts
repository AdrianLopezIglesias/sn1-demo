import type { entity_type } from "../../01_types/entity";
import type { rng_definition } from "../../02_engine/rng";
import type { rts2_skill_id_type } from "../../01_types/rts2/rts2_skill";
import type { rts2_aptitude_id_type } from "../../01_types/rts2/rts2_aptitude";
import type { rts2_skill_mastery_type } from "../../01_types/components/rts2_mastery_component";
import { get_rts2_skill, is_innate_skill } from "../../07_data/skills/skill_catalog";
import {
    mastery_grow_chance,
    mastery_grow_slowdown,
    mastery_speed_ceiling,
    mastery_speed_per_point,
    mastery_start_speed,
    mastery_start_success,
    mastery_success_ceiling,
    mastery_success_per_point,
} from "../../07_data/skills/mastery";

// A skill has three parts for each worker:
// access (is it in her skills list), speed and success chance (from her mastery points, capped by her aptitudes).
// Crafters without a mastery component (stations, bases) and innate skills always succeed at the usual speed.

function lerp(range: { lowest: number; highest: number }, t: number): number {
    return range.lowest + (range.highest - range.lowest) * t;
}

export function has_skill_access(entity: entity_type, skill_id: rts2_skill_id_type): boolean {
    return entity.components.rts2_skills?.skills.includes(skill_id) ?? false;
}

export function skill_mastery(entity: entity_type, skill_id: rts2_skill_id_type): rts2_skill_mastery_type | null {
    return entity.components.rts2_mastery?.skills[skill_id] ?? null;
}

function aptitude_of(entity: entity_type, aptitude_id: rts2_aptitude_id_type): number {
    return entity.components.rts2_aptitudes?.values[aptitude_id] ?? 0;
}

// How well her aptitudes fit a skill, from 0 to 1: the weighted average of the aptitudes it leans on.
// A skill that leans on nothing fits everyone fully.
export function aptitude_fit(entity: entity_type, skill_id: rts2_skill_id_type): number {
    const aptitudes = get_rts2_skill(skill_id)?.aptitudes;
    if (aptitudes === undefined) return 1;
    let total = 0;
    let weights = 0;
    for (const [id, lean] of Object.entries(aptitudes)) {
        if (lean === undefined) continue;
        total += aptitude_of(entity, id as rts2_aptitude_id_type) * lean.weight;
        weights += lean.weight;
    }
    return weights > 0 ? total / weights : 1;
}

// True when every aptitude the skill leans on is at least its minimum: she can read its recipe.
export function can_read_skill(entity: entity_type, skill_id: rts2_skill_id_type): boolean {
    const aptitudes = get_rts2_skill(skill_id)?.aptitudes;
    if (aptitudes === undefined) return true;
    for (const [id, lean] of Object.entries(aptitudes)) {
        if (lean === undefined) continue;
        if (aptitude_of(entity, id as rts2_aptitude_id_type) < lean.min) return false;
    }
    return true;
}

// True when this crafter's attempts at the skill can fail and grow: a worker with mastery, on a learned skill.
function skill_is_practiced(entity: entity_type, skill_id: rts2_skill_id_type): boolean {
    return entity.components.rts2_mastery !== undefined && !is_innate_skill(skill_id);
}

export function mastery_points(entity: entity_type, skill_id: rts2_skill_id_type): number {
    return skill_mastery(entity, skill_id)?.score ?? 0;
}

// The best success chance she can ever reach at this skill.
export function success_ceiling(entity: entity_type, skill_id: rts2_skill_id_type): number {
    return lerp(mastery_success_ceiling, aptitude_fit(entity, skill_id));
}

// The best speed she can ever reach at this skill.
export function speed_ceiling(entity: entity_type, skill_id: rts2_skill_id_type): number {
    return lerp(mastery_speed_ceiling, aptitude_fit(entity, skill_id));
}

// Her chance that one attempt makes the output. A failed attempt loses every input.
export function craft_success_chance(entity: entity_type, skill_id: rts2_skill_id_type): number {
    if (!skill_is_practiced(entity, skill_id)) return 1;
    const from_points = mastery_start_success + mastery_points(entity, skill_id) * mastery_success_per_point;
    return Math.min(success_ceiling(entity, skill_id), from_points);
}

// Her speed at the skill, as a multiple of its usual speed. 2 makes it in half its usual time.
export function craft_speed(entity: entity_type, skill_id: rts2_skill_id_type): number {
    if (!skill_is_practiced(entity, skill_id)) return 1;
    const from_points = mastery_start_speed + mastery_points(entity, skill_id) * mastery_speed_per_point;
    return Math.min(speed_ceiling(entity, skill_id), from_points);
}

// Gives her access to a skill, with 0 mastery points when she had none. Returns false when she already had it.
export function grant_skill(entity: entity_type, skill_id: rts2_skill_id_type): boolean {
    if (has_skill_access(entity, skill_id)) return false;
    const skills = entity.components.rts2_skills ?? { skills: [] };
    skills.skills.push(skill_id);
    entity.components.rts2_skills = skills;
    const mastery = entity.components.rts2_mastery;
    if (mastery !== undefined && !is_innate_skill(skill_id) && mastery.skills[skill_id] === undefined) {
        mastery.skills[skill_id] = { score: 0, attempts: 0, successes: 0 };
    }
    return true;
}

// Rolls one finished attempt: true when it makes the output.
export function roll_craft_success(rng: rng_definition, entity: entity_type, skill_id: rts2_skill_id_type): boolean {
    const chance = craft_success_chance(entity, skill_id);
    if (chance >= 1) return true;
    return rng.generate() < chance;
}

// After every finished attempt, success or fail: counts it, and maybe adds a mastery point.
// The chance of a point shrinks as her points grow.
export function record_craft_attempt(rng: rng_definition, entity: entity_type, skill_id: rts2_skill_id_type, succeeded: boolean): void {
    if (!skill_is_practiced(entity, skill_id)) return;
    const skills = entity.components.rts2_mastery!.skills;
    const mastery = skills[skill_id] ?? { score: 0, attempts: 0, successes: 0 };
    skills[skill_id] = mastery;
    mastery.attempts += 1;
    if (succeeded) mastery.successes += 1;
    const grow_chance = mastery_grow_chance / (1 + mastery.score * mastery_grow_slowdown);
    if (rng.generate() < grow_chance) mastery.score += 1;
}
