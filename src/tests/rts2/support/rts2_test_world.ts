import { pipe } from "remeda";
import { entity_manager_definition } from "../../../02_engine/entity_manager";
import { rng_definition } from "../../../02_engine/rng";
import type { entity_type } from "../../../01_types/entity";
import type { identity_id_type, job_type, role_id_type } from "../../../01_types/rts2/rts2_duty";
import { with_location } from "../../../04_builders/with_location";
import { with_mana } from "../../../04_builders/with_mana";
import { with_rts2_duty } from "../../../04_builders/with_rts2_duty";
import { with_rts2_mana_generator } from "../../../04_builders/with_rts2_mana_generator";
import { is_missing } from "../../../03_helpers/sn1/is";
import "../../register_node_window";

export function empty_manager(): entity_manager_definition {
    return new entity_manager_definition();
}

export function test_rng(): rng_definition {
    return new rng_definition(1);
}

export function spawn_bag_unit(manager: entity_manager_definition, x: number, y: number, bag_maximum: number): entity_type {
    return pipe(manager.spawn(), with_location(x, y, 0), with_mana(bag_maximum));
}

export function set_held_sun(unit: entity_type, amount: number): void {
    const bag = unit.components.mana;
    if (is_missing(bag)) {
        return;
    }
    bag.sun = amount;
}

export function spawn_sun_source(manager: entity_manager_definition, x: number, y: number, stored: number): entity_type {
    return pipe(
        manager.spawn(),
        with_location(x, y, 0),
        with_rts2_mana_generator({
            resource_id: "sun",
            kind: "slow",
            spawn_rate_hours: 1,
            max_storage: 10,
            spawn_quantity: 1,
            spawn_progress: 0,
            stored: stored,
        }),
    );
}

export function spawn_duty_unit(
    manager: entity_manager_definition,
    identity: identity_id_type,
    roles: role_id_type[],
    job: job_type | null,
): entity_type {
    return pipe(manager.spawn(), with_rts2_duty(identity, roles, job));
}
