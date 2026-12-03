import type { entity_type } from "../01_types/entity";

export const with_first_person =
    (yaw: number = 0) =>
    (e: entity_type): entity_type => {
        e.components.first_person = { active: false, yaw };
        return e;
    };
