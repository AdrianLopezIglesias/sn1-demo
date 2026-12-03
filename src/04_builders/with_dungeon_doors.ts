import type { entity_type } from "../01_types/entity";
import type { dungeon_doors_component_type } from "../01_types/components/dungeon_doors_component";

export const with_dungeon_doors =
    (doors: dungeon_doors_component_type) =>
    (e: entity_type): entity_type => {
        e.components.dungeon_doors = doors;
        return e;
    };
