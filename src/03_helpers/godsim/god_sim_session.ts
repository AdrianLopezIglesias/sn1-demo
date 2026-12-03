import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { god_sim_session_component_type } from "../../01_types/components/god_sim_session_component";
import type { god_sim_resource_id_type } from "../../01_types/godsim/god_sim_resource_id";
import { god_sim_empire_bar_ids } from "../../07_data/god_sim_resource_catalog";

export function get_god_sim_session(manager: entity_manager_definition): god_sim_session_component_type | undefined {
    return manager.query(["god_sim_session"])[0]?.components.god_sim_session;
}

export function empty_god_sim_stocks(start: number): Partial<Record<god_sim_resource_id_type, number>> {
    const stocks: Partial<Record<god_sim_resource_id_type, number>> = {};
    for (const id of god_sim_empire_bar_ids()) stocks[id] = start;
    return stocks;
}
