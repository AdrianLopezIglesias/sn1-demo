import type { entity_type } from "../../01_types/entity";
import { is } from "../sn1/is";
import { get_property } from "../sn1/get_property";
import { is_missing, is_number } from "../sn1/is";
import { not } from "../sn1/not";

export function unit_is_dead(unit: entity_type): boolean {
    const hp_is_missing = is_missing(unit, "components.hp");
    if (hp_is_missing) {
        return false;
    }
    const hp_current = get_property(unit, "components.hp.current", 0);
    if (not(is_number(hp_current))) {
        return false;
    }
    return is(Number(hp_current), "lower_or_equal_than", 0);
}
