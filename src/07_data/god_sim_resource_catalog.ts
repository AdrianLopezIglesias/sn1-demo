import type { god_sim_resource_definition_type } from "../01_types/godsim/god_sim_resource_definition";
import type { god_sim_resource_id_type } from "../01_types/godsim/god_sim_resource_id";
import { god_sim_resource_ids } from "../01_types/godsim/god_sim_resource_id";

export const god_sim_resource_catalog: Record<god_sim_resource_id_type, god_sim_resource_definition_type> = {
    grain: {
        resource_id: "grain",
        name: "Grain",
        fill_color: "#e6c21a",
        is_empire_bar: false,
    },
    water: {
        resource_id: "water",
        name: "Water",
        fill_color: "#3d7eff",
        is_empire_bar: true,
    },
    wood: {
        resource_id: "wood",
        name: "Wood",
        fill_color: "#8b5a2b",
        is_empire_bar: false,
    },
    stone: {
        resource_id: "stone",
        name: "Stone",
        fill_color: "#8a7a68",
        is_empire_bar: false,
    },
    flour: {
        resource_id: "flour",
        name: "Flour",
        fill_color: "#f0e6d4",
        is_empire_bar: false,
    },
    timber: {
        resource_id: "timber",
        name: "Timber",
        fill_color: "#c4a574",
        is_empire_bar: false,
    },
    fuel: {
        resource_id: "fuel",
        name: "Fuel",
        fill_color: "#e04545",
        is_empire_bar: true,
    },
    food: {
        resource_id: "food",
        name: "Food",
        fill_color: "#3cb86a",
        is_empire_bar: true,
    },
    work: {
        resource_id: "work",
        name: "Work",
        fill_color: "#9a7ad0",
        is_empire_bar: false,
    },
};

export function get_god_sim_resource(resource_id: string): god_sim_resource_definition_type | undefined {
    if (!(god_sim_resource_ids as readonly string[]).includes(resource_id)) {
        return undefined;
    }
    return god_sim_resource_catalog[resource_id as god_sim_resource_id_type];
}

export function god_sim_empire_bar_ids(): god_sim_resource_id_type[] {
    return god_sim_resource_ids.filter((id) => god_sim_resource_catalog[id].is_empire_bar);
}
