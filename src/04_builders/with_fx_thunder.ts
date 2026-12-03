import type { entity_type } from "../01_types/entity";
import type { fx_thunder_component_type } from "../01_types/components/fx_thunder_component";

export const with_fx_thunder =
    (fx_thunder: fx_thunder_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_thunder = fx_thunder;
        return e;
    };
