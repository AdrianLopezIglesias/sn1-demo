import { type entity_type } from "../01_types/entity";

export const with_terrain =
    (is_walkable: boolean, cost: number = 1) =>
    (e: entity_type): entity_type => {
        e.components.terrain = { is_walkable, cost };
        return e;
    };
