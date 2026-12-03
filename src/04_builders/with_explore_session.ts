import type { entity_type } from "../01_types/entity";
import type { explore_session_component_type } from "../01_types/components/explore_session_component";

export const with_explore_session =
    (session: explore_session_component_type) =>
    (e: entity_type): entity_type => {
        e.components.explore_session = session;
        return e;
    };
