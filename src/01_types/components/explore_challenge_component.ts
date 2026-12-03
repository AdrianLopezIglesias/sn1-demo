import type { explore_vital_color_type } from "../explore/explore_vital_color";

export type explore_toll_part_type = {
    color: explore_vital_color_type;
    amount: number;
};

export type explore_challenge_component_type = {
    template_id: string;
    toll_amount?: number;
    tolls?: explore_toll_part_type[];
};
