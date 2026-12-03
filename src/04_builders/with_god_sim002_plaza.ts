import type { entity_type } from "../01_types/entity";
import type { god_sim002_plaza_component_type } from "../01_types/components/god_sim002_plaza_component";

export const with_god_sim002_plaza =
    (plaza: god_sim002_plaza_component_type) =>
    (e: entity_type): entity_type => {
        e.components.god_sim002_plaza = { ...plaza };
        return e;
    };
