import type { entity_type } from "../01_types/entity";
import type { god_sim_session_component_type } from "../01_types/components/god_sim_session_component";

export const with_god_sim_session =
    (session: god_sim_session_component_type) =>
    (e: entity_type): entity_type => {
        e.components.god_sim_session = session;
        return e;
    };
