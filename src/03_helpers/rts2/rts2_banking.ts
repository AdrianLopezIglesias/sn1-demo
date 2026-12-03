import type { entity_type } from "../../01_types/entity";
import type { rng_definition } from "../../02_engine/rng";
import { banking_range, distance_weight_range, founder_banking_range, founder_distance_weight_range, genetics_inherit_chance } from "../../07_data/identities/genetics";
import { nudge_value } from "./rts2_mutation";
import { get_property } from "../sn1/get_property";
import { is, is_number } from "../sn1/is";
import { not } from "../sn1/not";

export const missing_banking = 1;
export const missing_distance_weight = 1;

function round_to_hundredths(value: number): number {
    return Math.round(value * 100) / 100;
}

export function banking(entity: entity_type): number {
    const stored = get_property(entity, "components.banking.value", missing_banking);
    if (not(is_number(stored))) {
        return missing_banking;
    }
    return Number(stored);
}

export function roll_founder_banking(rng: rng_definition): number {
    return round_to_hundredths(rng.generate(founder_banking_range.min, founder_banking_range.max));
}

// A child keeps the parent's banking with the inherit chance.
// Otherwise it takes a small step up or down, kept inside the banking range.
export function inherit_banking(rng: rng_definition, parent: entity_type, inherit_chance: number = genetics_inherit_chance): number {
    const keeps_parent = is(rng.generate(), "lower_than", inherit_chance);
    if (keeps_parent) {
        return banking(parent);
    }
    const nudged = nudge_value(rng, banking(parent), banking_range);
    return round_to_hundredths(Math.min(banking_range.max, Math.max(banking_range.min, nudged)));
}

export function distance_weight(entity: entity_type): number {
    const stored = get_property(entity, "components.banking.distance_weight", missing_distance_weight);
    if (not(is_number(stored))) {
        return missing_distance_weight;
    }
    return Number(stored);
}

export function roll_founder_distance_weight(rng: rng_definition): number {
    return round_to_hundredths(rng.generate(founder_distance_weight_range.min, founder_distance_weight_range.max));
}

// A child keeps the parent's distance weight with the inherit chance.
// Otherwise it takes a small step up or down, kept inside the distance weight range.
export function inherit_distance_weight(
    rng: rng_definition,
    parent: entity_type,
    inherit_chance: number = genetics_inherit_chance,
): number {
    const keeps_parent = is(rng.generate(), "lower_than", inherit_chance);
    if (keeps_parent) {
        return distance_weight(parent);
    }
    const nudged = nudge_value(rng, distance_weight(parent), distance_weight_range);
    return round_to_hundredths(Math.min(distance_weight_range.max, Math.max(distance_weight_range.min, nudged)));
}
