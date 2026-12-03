import type { entity_type } from "../../01_types/entity";
import type { word_grid_component_type } from "../../01_types/components/word_grid_component";
import type { entity_manager_definition } from "../../02_engine/entity_manager";

export function get_word_grid(manager: entity_manager_definition): word_grid_component_type | undefined {
    return manager.query(["word_grid"])[0]?.components.word_grid;
}

export function get_word_grid_champions(manager: entity_manager_definition): entity_type[] {
    return manager.query(["word_grid_champion"]);
}
