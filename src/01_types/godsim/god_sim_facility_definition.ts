import type { god_sim_facility_id_type } from "./god_sim_facility_id";

export type god_sim_facility_role_type = "harvest" | "craft" | "work";

export type god_sim_facility_definition_type = {
    facility_id: god_sim_facility_id_type;
    name: string;
    fill_color: string;
    role: god_sim_facility_role_type;
    start_count: number;
    makes_work: boolean;
};
