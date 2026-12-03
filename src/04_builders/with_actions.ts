import type { entity_type } from "../01_types/entity";
import type { actions_component_type } from "../01_types/components/actions_component";

export const with_actions =
    (actions: actions_component_type) =>
    (e: entity_type): entity_type => {
        e.components.actions = actions;
        return e;
    };
