import type { entity_type } from "../01_types/entity";
import type { god_sim_sim_component_type } from "../01_types/components/god_sim_sim_component";

export const with_god_sim_sim =
    (sim: god_sim_sim_component_type) =>
    (e: entity_type): entity_type => {
        e.components.god_sim_sim = { ...sim, job: { ...sim.job } };
        return e;
    };
