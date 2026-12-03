import type { entity_type } from "../../01_types/entity";
import type { desire_importance_type, desire_knob_type } from "../../01_types/rts2/desire_knob";
import type { desire_seed_type } from "../../01_types/rts2/desire_table";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import type { rng_definition } from "../../02_engine/rng";
import {
    rts2_identity_self_desire_knobs,
    self_desire_knob_spread,
    comfort_share,
    desire_curve_exponent,
} from "../../07_data/identities/self_desire_knobs";
import { founder_knob_ranges, genetics_inherit_chance, missing_knob_weight } from "../../07_data/identities/genetics";
import { is } from "../sn1/is";
import { nudge_value } from "./rts2_mutation";
import { banking, missing_banking } from "./rts2_banking";
import { week_knobs } from "./rts2_need_floor";
import type { rts2_sex_type } from "../../01_types/rts2/mate";
import { rts2_sex_self_desire_knobs } from "../../07_data/identities/mate";

function round_to_hundredths(value: number): number {
    return Math.round(value * 100) / 100;
}

// How loud the need for her next unit is while the worker holds `held` of this resource.
// Up to too little, her score for the good grows like (held / too_little) ^ desire_curve_exponent (importance at too little),
// so each unit is worth a little less than the one before, and each unit is worth what it adds to the score.
// Past too little, a unit is worth comfort_share of what the curve would give it, fading to 0 at enough.
// Holding enough or more, the need is silent; a resource she never uses (enough 0) is never wanted.
export function desire_knob_hunger(knob: desire_knob_type, held: number): number {
    const held_now = Math.max(0, held);
    if (held_now >= knob.enough || knob.too_little <= 0) {
        return 0;
    }
    const step = knob.importance * (((held_now + 1) / knob.too_little) ** desire_curve_exponent - (held_now / knob.too_little) ** desire_curve_exponent);
    if (held_now < knob.too_little) {
        return step;
    }
    const comfort_steps = Math.max(1, knob.enough - knob.too_little);
    return step * comfort_share * ((knob.enough - held_now) / comfort_steps);
}

// The curve drawn as rows: "want q at priority p" means the q-th unit is worth p.
// Units of equal worth are merged into one row that reaches the highest of them.
export function desire_seeds_from_knob(knob: desire_knob_type): desire_seed_type[] {
    const seeds: desire_seed_type[] = [];
    for (let held = 0; is(held, "lower_than", knob.enough); held = held + 1) {
        const priority = round_to_hundredths(desire_knob_hunger(knob, held));
        const priority_is_empty = is(priority, "lower_or_equal_than", 0);
        if (priority_is_empty) {
            continue;
        }
        const quantity = held + 1;
        const last_seed = seeds[seeds.length - 1];
        const merges_with_last = last_seed !== undefined && is(last_seed.priority, "equal_to", priority);
        if (merges_with_last) {
            last_seed.quantity = quantity;
            continue;
        }
        seeds.push({
            resource_ids: [knob.resource_id],
            quantity,
            priority,
        });
    }
    return seeds;
}

export function desire_seeds_from_knobs(knobs: readonly desire_knob_type[]): desire_seed_type[] {
    const seeds: desire_seed_type[] = [];
    for (const knob of knobs) {
        seeds.push(...desire_seeds_from_knob(knob));
    }
    return seeds;
}

type weight_gene_type = "too_little_weight" | "enough_weight";
const weight_genes: readonly weight_gene_type[] = ["too_little_weight", "enough_weight"];

function clamp_to_range(value: number, range: { min: number; max: number }): number {
    return Math.min(range.max, Math.max(range.min, value));
}

// One worker's take on the identity's genes: each nudged by a random factor around 1.
// A weight the table does not list starts at 1, and stays inside its range.
export function roll_desire_knob(rng: rng_definition, base: desire_importance_type, spread: number): desire_importance_type {
    const lowest_factor = 1 - spread;
    const highest_factor = 1 + spread;
    const importance = round_to_hundredths(base.importance * rng.generate(lowest_factor, highest_factor));
    const rolled: desire_importance_type = { resource_id: base.resource_id, importance };
    for (const gene of weight_genes) {
        const start = base[gene] ?? missing_knob_weight;
        const value = start * rng.generate(lowest_factor, highest_factor);
        rolled[gene] = round_to_hundredths(clamp_to_range(value, founder_knob_ranges[gene]));
    }
    return rolled;
}

export function roll_desire_knobs_for_identity(rng: rng_definition, identity: identity_id_type): desire_importance_type[] {
    const rolled: desire_importance_type[] = [];
    for (const base of rts2_identity_self_desire_knobs[identity]) {
        rolled.push(roll_desire_knob(rng, base, self_desire_knob_spread));
    }
    return rolled;
}

// A founder's genes, each rolled at random inside its founder range.
export function roll_founder_desire_knob(rng: rng_definition, resource_id: desire_importance_type["resource_id"]): desire_importance_type {
    const range = founder_knob_ranges.importance;
    const rolled: desire_importance_type = { resource_id, importance: round_to_hundredths(rng.generate(range.min, range.max)) };
    for (const gene of weight_genes) {
        const weight_range = founder_knob_ranges[gene];
        rolled[gene] = round_to_hundredths(rng.generate(weight_range.min, weight_range.max));
    }
    return rolled;
}

// A first-generation worker: a child of the identity's table, as if the table were her parent.
export function inherit_desire_knobs_from_table(rng: rng_definition, identity: identity_id_type): desire_importance_type[] {
    const inherited: desire_importance_type[] = [];
    for (const base of rts2_identity_self_desire_knobs[identity]) {
        inherited.push(inherit_desire_knob(rng, base));
    }
    return inherited;
}

// A child's genes: each one is the parent's with the inherit chance, otherwise a small step up or down from it.
// Importance only stays above 0; the weights stay inside their range.
export function inherit_desire_knob(
    rng: rng_definition,
    parent: desire_importance_type,
    inherit_chance: number = genetics_inherit_chance,
): desire_importance_type {
    const keeps = rng.generate() < inherit_chance;
    const importance = keeps
        ? parent.importance
        : Math.max(0.01, round_to_hundredths(nudge_value(rng, parent.importance, founder_knob_ranges.importance)));
    const child: desire_importance_type = { resource_id: parent.resource_id, importance };
    for (const gene of weight_genes) {
        const parent_weight = parent[gene] ?? missing_knob_weight;
        const range = founder_knob_ranges[gene];
        const keeps_weight = rng.generate() < inherit_chance;
        child[gene] = keeps_weight ? parent_weight : round_to_hundredths(clamp_to_range(nudge_value(rng, parent_weight, range), range));
    }
    return child;
}

// The identity's knobs, plus the knob for her own seed when she has a sex.
export function knob_table_for(identity: identity_id_type, sex: rts2_sex_type | null): desire_importance_type[] {
    const table = [...rts2_identity_self_desire_knobs[identity]];
    const has_no_knobs = is(table.length, "equal_to", 0);
    if (sex === null || has_no_knobs) {
        return table;
    }
    return [...table, ...rts2_sex_self_desire_knobs[sex]];
}

export function unit_sex(unit: entity_type | null): rts2_sex_type | null {
    return unit?.components.rts2_sex?.sex ?? null;
}

// Adds a rolled knob for her own seed when her knobs do not have one yet.
export function with_sex_knobs(
    rng: rng_definition,
    knobs: readonly desire_importance_type[],
    identity: identity_id_type,
    sex: rts2_sex_type,
): desire_importance_type[] {
    const result = [...knobs];
    const has_identity_knobs = rts2_identity_self_desire_knobs[identity].length > 0;
    if (!has_identity_knobs) {
        return result;
    }
    for (const base of rts2_sex_self_desire_knobs[sex]) {
        const already_has = result.some((knob) => is(knob.resource_id, "equal_to", base.resource_id));
        if (already_has) {
            continue;
        }
        result.push(roll_desire_knob(rng, base, self_desire_knob_spread));
    }
    return result;
}


// A child's importances: for each knob she will carry, one parent is picked at random (among those who carry it),
// and the child inherits that parent's importance, with the usual chance of a mutation.
export function mix_desire_knobs(
    rng: rng_definition,
    mother: entity_type,
    father: entity_type,
    identity: identity_id_type,
    child_sex: rts2_sex_type,
): desire_importance_type[] {
    const mixed: desire_importance_type[] = [];
    for (const base of knob_table_for(identity, child_sex)) {
        // Only the genes are passed on; her too_little and enough are worked out again at birth from them.
        const carriers: desire_importance_type[] = [];
        for (const parent of [mother, father]) {
            const own = parent.components.desire_knobs?.knobs.find((knob) => is(knob.resource_id, "equal_to", base.resource_id));
            if (own !== undefined) {
                carriers.push(own);
            }
        }
        const has_carrier = carriers.length > 0;
        const picked = has_carrier ? carriers[rng.generate_int(0, carriers.length - 1)]! : base;
        mixed.push(inherit_desire_knob(rng, picked));
    }
    return mixed;
}

// The knobs that count for this identity (and her sex): the worker's own where she has one,
// otherwise worked out from her week, her recipes and her banking.
export function unit_knobs_for_identity(unit: entity_type | null, identity: identity_id_type): desire_knob_type[] {
    const own_knobs = unit?.components.desire_knobs?.knobs ?? [];
    const sex = unit_sex(unit);
    const table = knob_table_for(identity, sex);
    const banking_value = unit === null ? missing_banking : banking(unit);
    const skill_ids = unit?.components.rts2_skills?.skills ?? [];
    const from_needs = week_knobs(
        table.map((entry) => entry.resource_id),
        identity,
        sex,
        skill_ids,
        banking_value,
    );
    const picked: desire_knob_type[] = [];
    for (const base of from_needs) {
        const own = own_knobs.find((knob) => is(knob.resource_id, "equal_to", base.resource_id));
        picked.push(own ?? base);
    }
    return picked;
}

// Sets her knobs from her week as it is now: her needs, the recipes she knows and her banking.
// Called at birth once her skills are known, and again when a founder is handed a missing recipe.
export function set_week_knobs(unit: entity_type, identity: identity_id_type): void {
    const sex = unit_sex(unit);
    const ids = knob_table_for(identity, sex).map((entry) => entry.resource_id);
    unit.components.desire_knobs = {
        knobs: week_knobs(ids, identity, sex, unit.components.rts2_skills?.skills ?? [], banking(unit)),
    };
}
