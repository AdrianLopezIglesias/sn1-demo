import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { is_missing } from "../sn1/is";
import { not } from "../sn1/not";

export function rts2_ledger_station_label(manager: entity_manager_definition, station_id: number): string {
    const entity = manager.get(station_id);
    if (is_missing(entity)) {
        return String(station_id);
    }
    const has_generator = not(is_missing(entity, "components.rts2_mana_generator"));
    if (has_generator) {
        return `spawner ${station_id}`;
    }
    const has_controllable = not(is_missing(entity, "components.controllable"));
    if (has_controllable) {
        return `base ${station_id}`;
    }
    const has_crafter = not(is_missing(entity, "components.rts2_crafter"));
    if (has_crafter) {
        return `transformer ${station_id}`;
    }
    return `station ${station_id}`;
}

export function rts2_ledger_operator_label(manager: entity_manager_definition, operator_id: number): string {
    const entity = manager.get(operator_id);
    if (is_missing(entity)) {
        return String(operator_id);
    }
    return `worker ${operator_id}`;
}
