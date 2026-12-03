import type { entity_type } from "../01_types/entity";
import type { ballistic_component_type } from "../01_types/components/ballistic_component";

export const with_ballistic =
    (data: ballistic_component_type) =>
    (e: entity_type): entity_type => {
        e.components.ballistic = { ...data };
        return e;
    };
