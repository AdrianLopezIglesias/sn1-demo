import type { entity_type } from "../01_types/entity";

export const with_rts2_base_home =
    (section_id: string) =>
    (e: entity_type): entity_type => {
        e.components.rts2_base_home = { section_id, offer_resources: false };
        return e;
    };
