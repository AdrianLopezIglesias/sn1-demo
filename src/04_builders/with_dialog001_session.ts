import type { entity_type } from "../01_types/entity";
import type { dialog001_session_component_type } from "../01_types/components/dialog001_session_component";

export const with_dialog001_session =
    (session: dialog001_session_component_type) =>
    (e: entity_type): entity_type => {
        e.components.dialog001_session = session;
        return e;
    };
