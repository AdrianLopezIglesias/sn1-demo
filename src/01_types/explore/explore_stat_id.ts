import { explore_vital_colors, type explore_vital_color_type } from "./explore_vital_color";

export const explore_stat_ids = [...explore_vital_colors, "weight", "score"] as const;

export type explore_stat_id_type = (typeof explore_stat_ids)[number];

export function is_explore_vital_stat(stat_id: explore_stat_id_type): stat_id is explore_vital_color_type {
    return (explore_vital_colors as readonly string[]).includes(stat_id);
}
