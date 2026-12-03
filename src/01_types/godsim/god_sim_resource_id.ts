export const god_sim_resource_ids = ["grain", "water", "wood", "stone", "flour", "timber", "fuel", "food", "work"] as const;

export type god_sim_resource_id_type = (typeof god_sim_resource_ids)[number];
