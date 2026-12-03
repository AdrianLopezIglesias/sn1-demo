import type { entity_type } from "../01_types/entity";
import type { rts2_modifier_instance_type } from "../01_types/rts2/rts2_modifier";

export const with_has_modifiers =
    (modifiers: readonly rts2_modifier_instance_type[] = []) =>
    (e: entity_type): entity_type => {
        e.components.has_modifiers = { modifiers: [...modifiers] };
        return e;
    };
