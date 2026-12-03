import type { entity_type } from "../01_types/entity";
import type { rts2_aptitude_values_type } from "../01_types/rts2/rts2_aptitude";

export const with_rts2_aptitudes =
    (values: rts2_aptitude_values_type) =>
    (e: entity_type): entity_type => {
        e.components.rts2_aptitudes = { values: { ...values } };
        return e;
    };
