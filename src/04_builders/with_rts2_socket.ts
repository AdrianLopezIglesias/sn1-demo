import type { entity_type } from "../01_types/entity";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import type { rts2_socket_kind_type } from "../01_types/rts2/rts2_socket";

export const with_rts2_socket =
    (kind: rts2_socket_kind_type, specialty: board_game_mana_color_type | null = null) =>
    (e: entity_type): entity_type => {
        e.components.rts2_socket = { kind, specialty };
        return e;
    };
