import type { board_game_mana_color_type } from "../boardgame/board_game_combat_types";
import type { rts2_socket_kind_type } from "./rts2_socket";

export type rts2_base_row_type = {
    base_id: number;
    name: string;
    kind: rts2_socket_kind_type;
    specialty: board_game_mana_color_type | null;
    mana_colors: board_game_mana_color_type[];
};
