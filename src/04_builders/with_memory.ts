import { type entity_type } from "../01_types/entity";

export const with_memory =
    () =>
    (e: entity_type): entity_type => {
        e.components.memory = { chunks: new Map() };
        return e;
    };
