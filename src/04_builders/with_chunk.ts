import { type entity_type } from "../01_types/entity";

export const with_chunk =
    () =>
    (e: entity_type): entity_type => {
        e.components.chunk = { x: null, y: null };
        return e;
    };
