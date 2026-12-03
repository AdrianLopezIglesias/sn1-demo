import type { entity_type } from "../01_types/entity";
import type { word_grid_champion_component_type } from "../01_types/components/word_grid_champion_component";

export const with_word_grid_champion =
    (champion: word_grid_champion_component_type) =>
    (e: entity_type): entity_type => {
        e.components.word_grid_champion = champion;
        return e;
    };
