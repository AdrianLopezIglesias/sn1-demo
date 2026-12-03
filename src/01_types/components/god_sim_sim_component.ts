import type { god_sim_resource_id_type } from "../godsim/god_sim_resource_id";

export type god_sim_sim_job_type =
    | { kind: "idle" }
    | { kind: "makeWork"; region_id: string; wait_ticks: number }
    | { kind: "pick"; region_id: string; resource_id: god_sim_resource_id_type }
    | { kind: "drop"; region_id: string; resource_id: god_sim_resource_id_type };

export type god_sim_sim_component_type = {
    sim_id: string;
    carry_resource_id: god_sim_resource_id_type | null;
    carry_amount: number;
    job: god_sim_sim_job_type;
};
