import type { board_game_mana_color_type } from "../boardgame/board_game_combat_types";
import type { board_game_key_id_type } from "../boardgame/dungeon_door_types";
import type { explore_stat_id_type } from "../explore/explore_stat_id";

export type hand_card_kind_type = "move" | "mana" | "item" | "status" | "fountain" | "toll" | "room";

export type hand_card_band_type = "bag" | "room" | "status" | "selected_room";

export type hand_card_layout_type = "vertical" | "horizontal";

export type hand_card_anchor_type = "hand" | "inspect" | "cast" | "discard" | "exit";

export type hand_card_component_type = {
    kind: hand_card_kind_type;
    champion_id: string;
    move_id: string | null;
    mana_color: board_game_mana_color_type | null;
    item_id: board_game_key_id_type | null;
    explore_piece_id?: number | null;
    explore_section_id?: string | null;
    explore_stat_id?: explore_stat_id_type | null;
    band?: hand_card_band_type;
    layout?: hand_card_layout_type;
    slot_index: number;
    stack_index: number;
    is_focused: boolean;
    angle: number;
    anchor: hand_card_anchor_type;
    alpha: number;
    wait_cinema: boolean;
    discard_boom: boolean;
};
