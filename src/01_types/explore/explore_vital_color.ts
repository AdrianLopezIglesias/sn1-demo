export const explore_vital_colors = ["red", "green", "yellow", "blue", "purple"] as const;

export type explore_vital_color_type = (typeof explore_vital_colors)[number];

export type explore_vital_map_type = Record<explore_vital_color_type, number>;
