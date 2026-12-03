import { type entity_type } from "../01_types/entity";

export const with_size =
    (width: number, height: number) =>
    (e: entity_type): entity_type => {
        e.components.size = { width, height };
        return e;
    };
