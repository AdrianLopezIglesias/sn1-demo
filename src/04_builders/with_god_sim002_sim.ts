import type { entity_type } from "../01_types/entity";
import type { god_sim002_sim_component_type } from "../01_types/components/god_sim002_sim_component";

export const with_god_sim002_sim =
    (sim: god_sim002_sim_component_type) =>
    (e: entity_type): entity_type => {
        e.components.god_sim002_sim = { ...sim };
        return e;
    };
