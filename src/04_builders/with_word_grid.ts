import type { entity_type } from "../01_types/entity";
import type { word_grid_component_type } from "../01_types/components/word_grid_component";

export const with_word_grid =
    (word_grid: word_grid_component_type) =>
    (e: entity_type): entity_type => {
        e.components.word_grid = word_grid;
        return e;
    };
