import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_game_key_id_type } from "../../01_types/boardgame/dungeon_door_types";
import type { dungeon_door_type } from "../../01_types/boardgame/dungeon_door_types";
import type { board_game_champion_component_type } from "../../01_types/components/board_game_champion_component";
import { find_champion } from "./get_board_game_combat";

export function get_dungeon_doors(manager: entity_manager_definition): dungeon_door_type[] {
    return manager.query(["dungeon_doors"])[0]?.components.dungeon_doors?.doors ?? [];
}

export function room_key_for(manager: entity_manager_definition, section_id: string): board_game_key_id_type | null {
    for (const door of get_dungeon_doors(manager)) {
        if (door.section_id === section_id) return door.key_id;
    }
    return null;
}

export function champion_has_key(champ: board_game_champion_component_type | undefined, key_id: board_game_key_id_type): boolean {
    return !!champ?.keys?.includes(key_id);
}

export function can_enter(manager: entity_manager_definition, champion_id: string | undefined, section_id: string): boolean {
    const key_id = room_key_for(manager, section_id);
    if (!key_id) return true;
    if (!champion_id) return false;
    return champion_has_key(find_champion(manager, champion_id), key_id);
}

export function can_cross(manager: entity_manager_definition, champion_id: string | undefined, _from_id: string, to_id: string): boolean {
    return can_enter(manager, champion_id, to_id);
}
