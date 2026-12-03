import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { god_sim002_session_component_type } from "../../01_types/components/god_sim002_session_component";

export function get_god_sim002_session(manager: entity_manager_definition): god_sim002_session_component_type | undefined {
    return manager.query(["god_sim002_session"])[0]?.components.god_sim002_session;
}
