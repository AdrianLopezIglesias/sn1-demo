import type { entity_type } from "../01_types/entity";
import type { fx_float_text_component_type } from "../01_types/components/fx_float_text_component";

export const with_fx_float_text =
    (fx_float_text: fx_float_text_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_float_text = fx_float_text;
        return e;
    };
