import { type entity_type } from "../01_types/entity";

export const with_share_memory =
    (range: number = 150) =>
    (e: entity_type): entity_type => {
        e.components.share_memory = { range };
        return e;
    };
