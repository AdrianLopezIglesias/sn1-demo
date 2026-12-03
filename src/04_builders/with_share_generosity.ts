import type { entity_type } from "../01_types/entity";

export const with_share_generosity =
    (generosity: number) =>
    (e: entity_type): entity_type => {
        e.components.share_generosity = { value: generosity };
        return e;
    };
