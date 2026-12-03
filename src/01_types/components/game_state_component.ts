import type { board_game_stage_id_type } from "../boardgame/board_game_types";
import type { match_flow_state_type } from "../boardgame/phase_types";

export type game_status_type = "waiting" | "in-progress" | "finished";

export type game_state_component_type = {
    status: game_status_type;
    /** Legacy coarse stage; boardgame prefers match_flow.phase_id. */
    board_stage?: board_game_stage_id_type;
    /** Phase / turn / priority / effect stack runtime. */
    match_flow?: match_flow_state_type;
};
