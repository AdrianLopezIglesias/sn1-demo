import { type entity_type } from "../01_types/entity";

export const with_pickable =
    (item_id: string, units: number) =>
    (e: entity_type): entity_type => {
        e.components.pickable = { item_id, units };
        return e;
    };
