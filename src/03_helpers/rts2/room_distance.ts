import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { get_entity_center } from "../math/geometry";
import { section_id_at_world } from "./rts2_region_lookup";
import { rts2_chip_section, rts2_hops_between } from "./rts2_spatial_cache";

export function entity_room_id(manager: entity_manager_definition, entity: entity_type): string | null {
    const home_id = entity.components.rts2_base_home?.section_id ?? entity.components.rts2_base_regions?.home_section_id;
    if (home_id) return home_id;
    const section = entity.components.board_game_section;
    if (section) return section.section_id;
    if (entity.components.mana_chip || entity.components.rts2_resource_chip) {
        return rts2_chip_section(manager, entity);
    }
    if (!entity.components.location) return null;
    const center = get_entity_center(entity);
    return section_id_at_world(manager, center.x, center.y);
}

export function room_distance(manager: entity_manager_definition, from: entity_type | string, to: entity_type | string): number | null {
    const from_id = typeof from === "string" ? from : entity_room_id(manager, from);
    const to_id = typeof to === "string" ? to : entity_room_id(manager, to);
    if (!from_id || !to_id) return null;
    return rts2_hops_between(manager, from_id, to_id);
}
