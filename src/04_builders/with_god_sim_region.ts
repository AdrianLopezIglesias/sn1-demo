import type { entity_type } from "../01_types/entity";
import type { god_sim_region_component_type } from "../01_types/components/god_sim_region_component";

export const with_god_sim_region =
    (region: god_sim_region_component_type) =>
    (e: entity_type): entity_type => {
        e.components.god_sim_region = { ...region, buffer: { ...region.buffer } };
        return e;
    };
