import { type entity_type } from "../01_types/entity";
import { type cargo_type } from "../01_types/components/carrier_component";

export const with_carrier =
    (max_weight: number = 100, initial_cargo: cargo_type[] = []) =>
    (e: entity_type): entity_type => {
        e.components.carrier = { max_weight, cargo: initial_cargo };
        return e;
    };
