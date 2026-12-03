import type { entity_type } from "../01_types/entity";
import type { rts2_mana_generator_component_type } from "../01_types/components/rts2_mana_generator_component";

export const with_rts2_mana_generator =
    (generator: rts2_mana_generator_component_type) =>
    (e: entity_type): entity_type => {
        e.components.rts2_mana_generator = { ...generator };
        return e;
    };
