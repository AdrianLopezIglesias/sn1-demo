import type { entity_type } from "../../01_types/entity";
import { missing_director_desire_strictness } from "../../01_types/components/director_desire_strictness_component";
import { is } from "../sn1/is";
import { get_property } from "../sn1/get_property";
import { is_number } from "../sn1/is";
import { not } from "../sn1/not";

export function director_desire_strictness(entity: entity_type): number {
    const stored_strictness = get_property(entity, "components.director_desire_strictness.value", missing_director_desire_strictness);
    if (not(is_number(stored_strictness))) {
        return missing_director_desire_strictness;
    }
    return Number(stored_strictness);
}

export function director_desire_strictness_digits(how_strict_the_worker_takes_director_desires: number): string {
    let scaled_strictness = Math.round(how_strict_the_worker_takes_director_desires * 10);
    const scaled_is_below_zero = is(scaled_strictness, "lower_than", 0);
    if (scaled_is_below_zero) {
        scaled_strictness = 0;
    }
    const scaled_is_above_ninety_nine = is(scaled_strictness, "larger_than", 99);
    if (scaled_is_above_ninety_nine) {
        scaled_strictness = 99;
    }
    return String(scaled_strictness);
}
