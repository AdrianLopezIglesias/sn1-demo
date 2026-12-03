export const god_sim_facility_ids = ["town_hall", "field", "well", "grove", "pit", "mill", "yard", "hearth", "kitchen", "house"] as const;

export type god_sim_facility_id_type = (typeof god_sim_facility_ids)[number];
