import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { god_sim_facility_id_type } from "../../01_types/godsim/god_sim_facility_id";
import type { god_sim_recipe_type } from "../../01_types/godsim/god_sim_recipe";
import type { god_sim_resource_id_type } from "../../01_types/godsim/god_sim_resource_id";
import { god_sim_found_recipe_for, god_sim_recipes_for_facility } from "../../07_data/god_sim_recipe_catalog";
import { god_sim_facility_catalog } from "../../07_data/god_sim_facility_catalog";

export function god_sim_buffer_amount(
    buffer: Partial<Record<god_sim_resource_id_type, number>>,
    resource_id: god_sim_resource_id_type,
): number {
    return buffer[resource_id] ?? 0;
}

export function god_sim_add_buffer(
    buffer: Partial<Record<god_sim_resource_id_type, number>>,
    resource_id: god_sim_resource_id_type,
    amount: number,
): void {
    buffer[resource_id] = god_sim_buffer_amount(buffer, resource_id) + amount;
}

export function god_sim_take_buffer(
    buffer: Partial<Record<god_sim_resource_id_type, number>>,
    resource_id: god_sim_resource_id_type,
    amount: number,
): boolean {
    if (god_sim_buffer_amount(buffer, resource_id) < amount) return false;
    const next = god_sim_buffer_amount(buffer, resource_id) - amount;
    if (next <= 0) delete buffer[resource_id];
    else buffer[resource_id] = next;
    return true;
}

export function god_sim_job_recipe(facility_id: god_sim_facility_id_type): god_sim_recipe_type | undefined {
    return god_sim_recipes_for_facility(facility_id).find((recipe) => recipe.kind === "harvest" || recipe.kind === "craft");
}

export function god_sim_need_recipe(region: { facility_id: god_sim_facility_id_type; is_site: boolean }): god_sim_recipe_type | undefined {
    if (region.is_site) return god_sim_found_recipe_for(region.facility_id);
    return god_sim_job_recipe(region.facility_id);
}

export function god_sim_work_recipe(facility_id: god_sim_facility_id_type): god_sim_recipe_type | undefined {
    return god_sim_recipes_for_facility(facility_id).find((recipe) => recipe.kind === "work");
}

export function god_sim_region_entities(manager: entity_manager_definition): entity_type[] {
    return manager.query(["god_sim_region", "location", "size"]);
}

export function god_sim_find_region(manager: entity_manager_definition, region_id: string): entity_type | undefined {
    return god_sim_region_entities(manager).find((e) => e.components.god_sim_region!.region_id === region_id);
}

export function god_sim_missing_amount(region: entity_type, resource_id: god_sim_resource_id_type): number {
    const recipe = god_sim_need_recipe(region.components.god_sim_region!);
    if (!recipe) return 0;
    const need = recipe.inputs.find((row) => row.resource_id === resource_id);
    if (!need) return 0;
    const have = god_sim_buffer_amount(region.components.god_sim_region!.buffer, resource_id);
    return Math.max(0, need.amount - have);
}

export function god_sim_region_wants(region: entity_type, resource_id: god_sim_resource_id_type): boolean {
    if (region.components.god_sim_region!.craft_ticks_left > 0) return false;
    return god_sim_missing_amount(region, resource_id) > 0;
}

export function god_sim_surplus_resource(region: entity_type, manager: entity_manager_definition): god_sim_resource_id_type | null {
    const self = region.components.god_sim_region!;
    if (self.is_site || self.craft_ticks_left > 0) return null;
    const recipe = god_sim_job_recipe(self.facility_id);
    const output_id = recipe?.output?.resource_id;
    if (!output_id) return null;
    if (god_sim_buffer_amount(self.buffer, output_id) <= 0) return null;
    const wanted = god_sim_region_entities(manager).some(
        (other) => other.components.god_sim_region!.region_id !== self.region_id && god_sim_region_wants(other, output_id),
    );
    return wanted ? output_id : null;
}

export function god_sim_work_shops(manager: entity_manager_definition): entity_type[] {
    return god_sim_region_entities(manager).filter((e) => {
        const region = e.components.god_sim_region!;
        if (region.is_site) return false;
        return god_sim_facility_catalog[region.facility_id]?.makes_work === true;
    });
}
