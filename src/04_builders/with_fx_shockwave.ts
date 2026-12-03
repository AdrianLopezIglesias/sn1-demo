import type { entity_type } from "../01_types/entity";
import type { fx_shockwave_component_type } from "../01_types/components/fx_shockwave_component";

export const with_fx_shockwave =
    (fx_shockwave: fx_shockwave_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_shockwave = fx_shockwave;
        return e;
    };
