import type { entity_type } from "../01_types/entity";
import type { rts2_sex_type } from "../01_types/rts2/mate";

export const with_rts2_sex =
    (sex: rts2_sex_type) =>
    (e: entity_type): entity_type => {
        e.components.rts2_sex = { sex };
        return e;
    };
