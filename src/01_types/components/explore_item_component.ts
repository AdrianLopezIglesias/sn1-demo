import type { explore_vital_color_type } from "../explore/explore_vital_color";

export type explore_item_component_type = {
    item_id: string;
    name: string;
    size: number;
    stowed: boolean;
    vital_mods?: Partial<Record<explore_vital_color_type, number>>;
    carry_weight?: number;
};
