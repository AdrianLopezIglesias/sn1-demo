// src/04_builders/with_keyboard_input.ts
import { type entity_type } from "../01_types/entity";

export const with_keyboard_input =
    () =>
    (e: entity_type): entity_type => {
        e.components.keyboard_input = {
            held: new Set(),
            mouse: { x: 0, y: 0 },
            world_mouse: { x: 0, y: 0 },
            released: new Set(),
            pressed: new Set(),
            wheel_delta: 0,
            mouse_delta: { x: 0, y: 0 },
            pointer_locked: false,
        };
        return e;
    };
