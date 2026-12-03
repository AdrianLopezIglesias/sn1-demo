import { type entity_type } from "../01_types/entity";
import { type game_status_type } from "../01_types/components/game_state_component";
import type { board_game_stage_id_type } from "../01_types/boardgame/board_game_types";
import type { match_flow_state_type } from "../01_types/boardgame/phase_types";

export const with_game_state =
    (status: game_status_type = "in-progress", board_stage?: board_game_stage_id_type, match_flow?: match_flow_state_type) =>
    (e: entity_type): entity_type => {
        e.components.game_state = { status, board_stage, match_flow };
        return e;
    };
