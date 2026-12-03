import type { entity_type } from "../01_types/entity";

export const with_rts2_seasons =
    () =>
    (e: entity_type): entity_type => {
        e.components.rts2_seasons = { spells: [] };
        return e;
    };
