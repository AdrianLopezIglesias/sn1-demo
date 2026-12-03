import type { command_handler_type } from "./command_handler";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_missing, is_number } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";

export const damage_entity_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (is_missing(payload)) {
            return;
        }
        const target_id = get_property(payload, "id");
        if (not(is_number(target_id))) {
            return;
        }
        const damage = get_property(payload, "amount");
        if (not(is_number(damage))) {
            return;
        }
        const target = manager.get(Number(target_id));
        if (is_missing(target)) {
            return;
        }
        const hp_is_missing = is_missing(target, "components.hp");
        if (hp_is_missing) {
            return;
        }
        const hp = target.components.hp;
        if (is_missing(hp)) {
            return;
        }
        const hp_current = get_property(hp, "current");
        if (not(is_number(hp_current))) {
            return;
        }
        const hp_max = get_property(hp, "max");
        if (not(is_number(hp_max))) {
            return;
        }
        let next_hp = Number(hp_current) - Number(damage);
        const hp_is_below_zero = is(next_hp, "lower_than", 0);
        if (hp_is_below_zero) {
            next_hp = 0;
        }
        const hp_is_above_max = is(next_hp, "larger_than", Number(hp_max));
        if (hp_is_above_max) {
            next_hp = Number(hp_max);
        }
        hp.current = next_hp;
    },
};
