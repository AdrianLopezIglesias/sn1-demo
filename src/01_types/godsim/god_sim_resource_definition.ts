import type { god_sim_resource_id_type } from "./god_sim_resource_id";

export type god_sim_resource_definition_type = {
    resource_id: god_sim_resource_id_type;
    name: string;
    fill_color: string;
    is_empire_bar: boolean;
};
