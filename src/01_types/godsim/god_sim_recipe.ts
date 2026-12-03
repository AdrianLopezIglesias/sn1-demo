import type { god_sim_facility_id_type } from "./god_sim_facility_id";
import type { god_sim_resource_id_type } from "./god_sim_resource_id";

export type god_sim_recipe_kind_type = "harvest" | "craft" | "found" | "work";

export type god_sim_recipe_input_type = {
    resource_id: god_sim_resource_id_type;
    amount: number;
};

export type god_sim_recipe_output_type = {
    resource_id: god_sim_resource_id_type;
    amount: number;
};

export type god_sim_recipe_type = {
    recipe_id: string;
    kind: god_sim_recipe_kind_type;
    facility_id: god_sim_facility_id_type;
    inputs: readonly god_sim_recipe_input_type[];
    output: god_sim_recipe_output_type | null;
    duration_ticks: number;
};

export type god_sim_home_consume_type = {
    resource_id: god_sim_resource_id_type;
    amount: number;
    interval_ticks: number;
};
