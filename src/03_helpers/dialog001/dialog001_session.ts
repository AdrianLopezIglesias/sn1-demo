import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { dialog001_session_component_type } from "../../01_types/components/dialog001_session_component";

export function get_dialog001_session(manager: entity_manager_definition): dialog001_session_component_type | undefined {
    return manager.query(["dialog001_session"])[0]?.components.dialog001_session;
}
