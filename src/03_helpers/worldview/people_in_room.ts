import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { world_view_type } from "../../01_types/worldview/world_view";

export type person_in_room_type = {
    entity_id: number;
    actor_id: string;
    bag: world_view_type;
};

export function people_in_room(manager: entity_manager_definition, section_id: string): person_in_room_type[] {
    const out: person_in_room_type[] = [];
    for (const e of manager.query(["world_view", "board_game_piece"])) {
        if (e.components.board_game_piece!.section_id !== section_id) continue;
        const actor_id = e.components.board_game_piece!.champion_id;
        const bag = e.components.world_view;
        if (!actor_id || !bag) continue;
        out.push({ entity_id: e.id, actor_id, bag });
    }
    return out;
}
