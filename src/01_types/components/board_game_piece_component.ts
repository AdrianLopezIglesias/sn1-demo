import type { board_game_mana_color_type } from "../boardgame/board_game_combat_types";
import type { board_game_key_id_type } from "../boardgame/dungeon_door_types";
import type { board_game_piece_type } from "../boardgame/board_game_types";

export type board_game_piece_component_type = {
    section_id: string;
    piece_type: board_game_piece_type;
    is_selected: boolean;
    /** Collision / pick radius in world units. */
    radius: number;
    /** Mouse may pick this piece (default true). Drop policy gates reassignment. */
    can_pick: boolean;
    /** C1 | C2 | C3 for champion markers. */
    champion_id?: string;
    /** Home champion section id for harvest return. */
    home_section_id?: string;
    /** Owning player (p1 / p2). */
    owner_player_id?: string;
    mana_color?: board_game_mana_color_type;
    key_id?: board_game_key_id_type;
    assigned_destination?: { x: number; y: number };
};
