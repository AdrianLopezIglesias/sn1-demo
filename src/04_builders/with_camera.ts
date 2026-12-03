// src/04_builders/with_camera.ts
import { type entity_type } from "../01_types/entity";

export const with_camera =
    (x: number = 0, y: number = 0, speed: number = 15, zoom: number = 1) =>
    (e: entity_type): entity_type => {
        e.components.camera = { x, y, speed, zoom };
        return e;
    };
