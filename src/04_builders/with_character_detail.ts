import type { entity_type } from "../01_types/entity";
import type { character_detail_component_type } from "../01_types/components/character_detail_component";

export const with_character_detail =
    (character_detail: character_detail_component_type) =>
    (e: entity_type): entity_type => {
        e.components.character_detail = character_detail;
        return e;
    };
