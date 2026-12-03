import type { entity_type } from "../01_types/entity";
import type { explore_inventory_component_type, explore_inventory_item_type } from "../01_types/components/explore_inventory_component";

export const with_explore_inventory =
    (max_weight: number, items: explore_inventory_item_type[] = []) =>
    (e: entity_type): entity_type => {
        const inventory: explore_inventory_component_type = {
            max_weight,
            items: items.map((item) => ({ ...item })),
        };
        e.components.explore_inventory = inventory;
        return e;
    };
