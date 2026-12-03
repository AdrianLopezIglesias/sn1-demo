import type { board_game_mana_color_type, board_game_status_instance_type } from "../boardgame/board_game_combat_types";
import type { board_game_key_id_type } from "../boardgame/dungeon_door_types";

export type board_game_champion_component_type = {
    champion_id: string;
    player_id: string;
    slot: string;
    name: string;
    life_points: number;
    life_points_max: number;
    base_ap: number;
    mana: Record<board_game_mana_color_type, number>;
    keys: board_game_key_id_type[];
    move_ids: string[];
    statuses: board_game_status_instance_type[];
    behavior: string | null;
    vision_range?: number;
};
