import { type entity_type } from "../01_types/entity";

export const with_awareness =
    () =>
    (e: entity_type): entity_type => {
        e.components.awareness = {
            known_enemies: new Set(),
            known_allies: new Set(),
        };
        return e;
    };
