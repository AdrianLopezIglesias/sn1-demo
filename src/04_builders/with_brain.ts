import { type entity_type } from "../01_types/entity";

export const with_brain =
    (id: string = "standard") =>
    (e: entity_type): entity_type => {
        e.components.brain = { id };
        return e;
    };
