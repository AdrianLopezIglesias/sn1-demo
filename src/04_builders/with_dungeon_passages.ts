import type { entity_type } from "../01_types/entity";
import type { dungeon_passages_component_type } from "../01_types/components/dungeon_passages_component";

export const with_dungeon_passages =
    (passages: dungeon_passages_component_type) =>
    (e: entity_type): entity_type => {
        e.components.dungeon_passages = passages;
        return e;
    };
