import { type entity_type } from "../01_types/entity";

export const with_collision =
    (radius: number = 7.5, is_static: boolean = false) =>
    (e: entity_type): entity_type => {
        e.components.collision = { shape: "circle", radius, is_static };
        return e;
    };

export const with_area_collision =
    (width: number, height: number, is_static: boolean = true) =>
    (e: entity_type): entity_type => {
        e.components.collision = { shape: "rectangle", width, height, is_static };
        return e;
    };
