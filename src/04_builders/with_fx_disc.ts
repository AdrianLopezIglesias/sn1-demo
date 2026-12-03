import type { entity_type } from "../01_types/entity";
import type { fx_disc_component_type } from "../01_types/components/fx_disc_component";

export const with_fx_disc =
    (fx_disc: fx_disc_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_disc = fx_disc;
        return e;
    };
