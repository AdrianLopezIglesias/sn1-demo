import type { entity_type } from "../01_types/entity";

export const with_banking =
    (banking: number, distance_weight: number) =>
    (e: entity_type): entity_type => {
        e.components.banking = { value: banking, distance_weight };
        return e;
    };
