import { type entity_type } from "../01_types/entity";
import { type action_component_type } from "../01_types/components/action_component";

export const with_action =
    (initial_action?: action_component_type) =>
    (e: entity_type): entity_type => {
        e.components.action = initial_action ?? { type: "none" };
        return e;
    };
