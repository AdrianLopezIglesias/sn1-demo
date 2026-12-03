import { type entity_type } from "../01_types/entity";

export const with_sight =
    (range: number = 150) =>
    (e: entity_type): entity_type => {
        e.components.sight = { range };
        return e;
    };
