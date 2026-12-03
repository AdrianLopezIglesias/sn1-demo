import { type entity_type } from "../01_types/entity";
import { type path_component_type } from "../01_types/components/path_component";

export const with_path =
    (initial_path?: path_component_type) =>
    (e: entity_type): entity_type => {
        e.components.path = initial_path ?? { waypoints: [], current_index: 0 };
        return e;
    };
