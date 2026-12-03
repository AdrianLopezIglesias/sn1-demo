import type { entity_type } from "../01_types/entity";

export const with_sprite_preview =
    (index: number = 0, size: number = 96) =>
    (e: entity_type): entity_type => {
        e.components.sprite_preview = { index, size };
        return e;
    };
