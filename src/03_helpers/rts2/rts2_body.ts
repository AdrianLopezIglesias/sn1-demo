import type { entity_type } from "../../01_types/entity";
import type { rng_definition } from "../../02_engine/rng";
import { body_ranges, standard_worker_body, type worker_body_type } from "../../07_data/identities/genetics";

// What her body is right now: max hp, speed and bag size.
export function body_of(entity: entity_type): worker_body_type {
    return {
        hp: entity.components.hp?.max ?? body_ranges.hp.min,
        speed: entity.components.speed?.value ?? body_ranges.speed.min,
        carry: entity.components.mana?.maximum ?? body_ranges.carry.min,
    };
}

// Every child gets the standard body: nothing comes from the mother or the father.
export function inherit_body(_rng: rng_definition, _mother: entity_type, _father: entity_type): worker_body_type {
    return { ...standard_worker_body };
}
