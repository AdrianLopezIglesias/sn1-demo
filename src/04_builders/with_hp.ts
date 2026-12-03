import { type entity_type } from "../01_types/entity";

export const with_hp =
    (max_hp: number = 100) =>
    (e: entity_type): entity_type => {
        e.components.hp = { current: max_hp, max: max_hp };
        return e;
    };
