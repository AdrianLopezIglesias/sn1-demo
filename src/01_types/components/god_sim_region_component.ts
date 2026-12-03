import type { god_sim_facility_id_type } from "../godsim/god_sim_facility_id";
import type { god_sim_resource_id_type } from "../godsim/god_sim_resource_id";

export type god_sim_region_component_type = {
    region_id: string;
    facility_id: god_sim_facility_id_type;
    is_site: boolean;
    buffer: Partial<Record<god_sim_resource_id_type, number>>;
    craft_recipe_id: string | null;
    craft_ticks_left: number;
};
