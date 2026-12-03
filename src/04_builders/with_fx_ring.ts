import type { entity_type } from "../01_types/entity";
import type { fx_ring_component_type } from "../01_types/components/fx_ring_component";

export const with_fx_ring =
    (fx_ring: fx_ring_component_type) =>
    (e: entity_type): entity_type => {
        e.components.fx_ring = fx_ring;
        return e;
    };
