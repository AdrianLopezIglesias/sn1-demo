import type { entity_type } from "../01_types/entity";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import type { board_game_key_id_type } from "../01_types/boardgame/dungeon_door_types";
import type { board_game_piece_type } from "../01_types/boardgame/board_game_types";

export type with_board_game_piece_opts_type = {
    can_pick?: boolean;
    champion_id?: string;
    home_section_id?: string;
    owner_player_id?: string;
    mana_color?: board_game_mana_color_type;
    key_id?: board_game_key_id_type;
};

export const with_board_game_piece =
    (section_id: string, piece_type: board_game_piece_type, radius: number = 28, opts: with_board_game_piece_opts_type | boolean = true) =>
    (e: entity_type): entity_type => {
        const o: with_board_game_piece_opts_type = typeof opts === "boolean" ? { can_pick: opts } : opts;
        e.components.board_game_piece = {
            section_id,
            piece_type,
            is_selected: false,
            radius,
            can_pick: o.can_pick ?? true,
            champion_id: o.champion_id,
            home_section_id: o.home_section_id,
            owner_player_id: o.owner_player_id,
            mana_color: o.mana_color,
            key_id: o.key_id,
        };
        return e;
    };
