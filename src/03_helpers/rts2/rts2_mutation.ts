import type { rng_definition } from "../../02_engine/rng";
import { genetics_mutation_step } from "../../07_data/identities/genetics";

// A nudge: the value goes up or down (even odds) by a random amount
// of at most genetics_mutation_step times the width of its range.
export function nudge_value(rng: rng_definition, value: number, range: { min: number; max: number }): number {
    const largest_step = (range.max - range.min) * genetics_mutation_step;
    const step = rng.generate(0, largest_step);
    const direction = rng.generate() < 0.5 ? -1 : 1;
    return value + direction * step;
}
