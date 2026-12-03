// src/04_builders/with_speed.ts
import { type entity_type } from "../01_types/entity";

export const with_speed =
    (value: number) =>
    (e: entity_type): entity_type => {
        e.components.speed = { value };
        return e;
    };
