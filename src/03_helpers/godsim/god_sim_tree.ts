import type { god_sim_facility_id_type } from "../../01_types/godsim/god_sim_facility_id";
import type { god_sim_recipe_type } from "../../01_types/godsim/god_sim_recipe";
import type { god_sim_resource_id_type } from "../../01_types/godsim/god_sim_resource_id";
import { god_sim_facility_catalog } from "../../07_data/god_sim_facility_catalog";
import { god_sim_found_recipe_for, god_sim_recipe_catalog, god_sim_recipes_for_facility } from "../../07_data/god_sim_recipe_catalog";
import { god_sim_empire_bar_ids } from "../../07_data/god_sim_resource_catalog";

export function god_sim_producer_of(resource_id: god_sim_resource_id_type): god_sim_recipe_type | undefined {
    return Object.values(god_sim_recipe_catalog).find((recipe) => recipe.kind !== "found" && recipe.output?.resource_id === resource_id);
}

export function god_sim_work_recipes(): god_sim_recipe_type[] {
    return Object.values(god_sim_recipe_catalog).filter((recipe) => recipe.kind === "work");
}

export function god_sim_found_recipes(): god_sim_recipe_type[] {
    return Object.values(god_sim_recipe_catalog).filter((recipe) => recipe.kind === "found");
}

export function god_sim_facility_makes_work(facility_id: god_sim_facility_id_type): boolean {
    return god_sim_facility_catalog[facility_id].makes_work;
}

export function god_sim_active_recipes(facility_id: god_sim_facility_id_type): god_sim_recipe_type[] {
    return god_sim_recipes_for_facility(facility_id);
}

export function god_sim_site_recipe(facility_id: god_sim_facility_id_type): god_sim_recipe_type | undefined {
    return god_sim_found_recipe_for(facility_id);
}

export function god_sim_lose_resource_ids(): god_sim_resource_id_type[] {
    return god_sim_empire_bar_ids();
}
