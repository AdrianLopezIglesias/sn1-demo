import type { board_game_mana_color_type } from "../boardgame/board_game_combat_types";

export type rts2_socket_kind_type = "base" | "vault" | "spawner" | "choke";

export type rts2_socket_spec_type = {
    kind: rts2_socket_kind_type;
    specialty: board_game_mana_color_type | null;
};
