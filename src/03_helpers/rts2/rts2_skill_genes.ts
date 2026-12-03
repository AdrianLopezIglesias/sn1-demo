import type { entity_type } from "../../01_types/entity";
import type { rng_definition } from "../../02_engine/rng";
import type { rts2_skill_id_type } from "../../01_types/rts2/rts2_skill";
import { rts2_aptitude_ids, type rts2_aptitude_values_type } from "../../01_types/rts2/rts2_aptitude";
import type { rts2_mastery_component_type } from "../../01_types/components/rts2_mastery_component";
import {
    aptitude_copy_parent_chance,
    aptitude_mutation_step,
    founder_aptitude_range,
    founder_mastery_range,
    founder_min_makers_per_recipe,
    founder_skill_count,
    genetics_inherit_chance,
    skill_single_parent_chance,
} from "../../07_data/identities/genetics";
import { is_innate_skill, rts2_craft_skill_ids } from "../../07_data/skills/skill_catalog";
import { aptitude_fit, can_read_skill } from "./rts2_mastery";

// How a worker gets her aptitudes and her skills at birth: rolled for a founder, inherited for a child.

export type rts2_skill_birth_type = {
    skills: rts2_skill_id_type[];
    mastery: rts2_mastery_component_type["skills"];
};

function clamp01(value: number): number {
    return Math.min(1, Math.max(0, value));
}

function round_to_hundredths(value: number): number {
    return Math.round(value * 100) / 100;
}

function shuffled<T>(rng: rng_definition, items: readonly T[]): T[] {
    const list = [...items];
    for (let i = list.length - 1; i > 0; i--) {
        const j = rng.generate_int(0, i);
        const swap = list[i]!;
        list[i] = list[j]!;
        list[j] = swap;
    }
    return list;
}

export function roll_founder_aptitudes(rng: rng_definition): rts2_aptitude_values_type {
    const values = {} as rts2_aptitude_values_type;
    for (const id of rts2_aptitude_ids) {
        values[id] = round_to_hundredths(rng.generate(founder_aptitude_range.min, founder_aptitude_range.max));
    }
    return values;
}

// Each aptitude: usually the average of both parents, sometimes a copy of one of them. Then it may mutate.
export function inherit_aptitudes(rng: rng_definition, mother: entity_type, father: entity_type): rts2_aptitude_values_type {
    const values = {} as rts2_aptitude_values_type;
    for (const id of rts2_aptitude_ids) {
        const from_mother = mother.components.rts2_aptitudes?.values[id] ?? 0;
        const from_father = father.components.rts2_aptitudes?.values[id] ?? 0;
        let value = (from_mother + from_father) / 2;
        if (rng.generate() < aptitude_copy_parent_chance) {
            value = rng.generate() < 0.5 ? from_mother : from_father;
        }
        if (rng.generate() >= genetics_inherit_chance) {
            value += rng.generate(-aptitude_mutation_step, aptitude_mutation_step);
        }
        values[id] = round_to_hundredths(clamp01(value));
    }
    return values;
}

// A founder: a few learnable skills her aptitudes can read, each with a rolled mastery score, plus her innate skills.
// `holder` only needs her aptitudes, to check which recipes she can read.
// `required` skills come first, whether she can read them or not; the rest of her founder_skill_count are rolled.
export function roll_founder_skills(
    rng: rng_definition,
    holder: entity_type,
    innate: readonly rts2_skill_id_type[],
    required: readonly rts2_skill_id_type[] = [],
): rts2_skill_birth_type {
    const readable = rts2_craft_skill_ids.filter((id) => can_read_skill(holder, id) && !required.includes(id));
    const picks = [...required, ...shuffled(rng, readable).slice(0, Math.max(0, founder_skill_count - required.length))];
    const mastery: rts2_mastery_component_type["skills"] = {};
    for (const id of picks) {
        mastery[id] = { score: rng.generate_int(founder_mastery_range.min, founder_mastery_range.max), attempts: 0, successes: 0 };
    }
    return { skills: [...picks, ...innate], mastery };
}

// A child: every learnable skill both parents have, and each one only one parent has with a chance.
// Mastery starts at 0 in all of them. Her innate skills come from her own sex, not from her parents.
export function inherit_skills(rng: rng_definition, mother: entity_type, father: entity_type, innate: readonly rts2_skill_id_type[]): rts2_skill_birth_type {
    const from_mother = new Set(mother.components.rts2_skills?.skills ?? []);
    const from_father = new Set(father.components.rts2_skills?.skills ?? []);
    const skills: rts2_skill_id_type[] = [];
    const mastery: rts2_mastery_component_type["skills"] = {};
    for (const id of rts2_craft_skill_ids) {
        const mother_has = from_mother.has(id);
        const father_has = from_father.has(id);
        if (!mother_has && !father_has) continue;
        const both_have = mother_has && father_has;
        if (!both_have && rng.generate() >= skill_single_parent_chance) continue;
        skills.push(id);
        mastery[id] = { score: 0, attempts: 0, successes: 0 };
    }
    for (const id of innate) {
        if (is_innate_skill(id) && !skills.includes(id)) skills.push(id);
    }
    return { skills, mastery };
}

// After a team's founders are rolled: every learnable recipe that fewer than founder_min_makers_per_recipe of them drew
// is handed out until that many know it, so every good has a few makers from the first day.
// Each time it goes to the founder who does not know it yet whose aptitudes fit it best,
// among those who can read it (any founder, if none can).
// It is an extra skill, on top of her picks, with a mastery score rolled like any founder skill.
// Returns the recipes it handed out, once per founder it went to, in catalog order.
export function cover_missing_founder_skills(rng: rng_definition, founders: readonly entity_type[]): rts2_skill_id_type[] {
    const handed: rts2_skill_id_type[] = [];
    if (founders.length === 0) return handed;
    for (const skill_id of rts2_craft_skill_ids) {
        let makers = founders.filter((founder) => founder.components.rts2_skills?.skills.includes(skill_id)).length;
        while (makers < founder_min_makers_per_recipe) {
            const learners = founders.filter((founder) => !founder.components.rts2_skills?.skills.includes(skill_id));
            if (learners.length === 0) break;
            const readers = learners.filter((founder) => can_read_skill(founder, skill_id));
            const pool = readers.length > 0 ? readers : learners;
            let best = pool[0]!;
            for (const founder of pool) {
                if (aptitude_fit(founder, skill_id) > aptitude_fit(best, skill_id)) best = founder;
            }
            const skills = best.components.rts2_skills ?? { skills: [] };
            skills.skills.push(skill_id);
            best.components.rts2_skills = skills;
            const mastery = best.components.rts2_mastery ?? { skills: {} };
            mastery.skills[skill_id] = { score: rng.generate_int(founder_mastery_range.min, founder_mastery_range.max), attempts: 0, successes: 0 };
            best.components.rts2_mastery = mastery;
            handed.push(skill_id);
            makers = makers + 1;
        }
    }
    return handed;
}
