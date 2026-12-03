import type { entity_type } from "../01_types/entity";
import type { explore_item_component_type } from "../01_types/components/explore_item_component";

export const with_explore_item =
    (item: explore_item_component_type) =>
    (e: entity_type): entity_type => {
        e.components.explore_item = {
            ...item,
            stowed: item.stowed ?? false,
        };
        return e;
    };
