import type { entity_type } from "../01_types/entity";
import type { fx_fire_component_type } from "../01_types/components/fx_fire_component";

export const with_fx_fire =
    (fx_fire: fx_fire_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_fire = fx_fire;
        return e;
    };
