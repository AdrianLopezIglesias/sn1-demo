import type { god_sim_facility_id_type } from "../godsim/god_sim_facility_id";
import type { god_sim_resource_id_type } from "../godsim/god_sim_resource_id";

export type god_sim_session_component_type = {
    stocks: Partial<Record<god_sim_resource_id_type, number>>;
    stock_max: number;
    lost: boolean;
    status_text: string;
    found_facility_id: god_sim_facility_id_type;
};
