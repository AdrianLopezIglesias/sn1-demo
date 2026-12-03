import type { command_handler_type } from "./command_handler";
import { advance_marker_turn, get_match_flow } from "../03_helpers/boardgame/match_flow";

export type advance_marker_turn_command_type = command_handler_type;

export const advance_marker_turn_command: advance_marker_turn_command_type = {
    execute(manager) {
        const flow = get_match_flow(manager);
        if (!flow) return;
        if (flow.phase_id !== "main") return;
        if (flow.active_marker_piece_id == null) return;
        advance_marker_turn(manager, flow);
        for (const e of manager.query(["board_game_piece"])) {
            e.components.board_game_piece!.is_selected = false;
        }
    },
};
