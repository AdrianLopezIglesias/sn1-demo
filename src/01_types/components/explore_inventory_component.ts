import type { explore_vital_color_type } from "../explore/explore_vital_color";

export type explore_inventory_item_type = {
    item_id: string;
    name: string;
    size: number;
    piece_id: number;
    vital_mods?: Partial<Record<explore_vital_color_type, number>>;
    carry_weight?: number;
};

export type explore_inventory_component_type = {
    max_weight: number;
    items: explore_inventory_item_type[];
};
