import type { command_handler_type } from "./command_handler";
import { begin_champion_round, get_match_flow } from "../03_helpers/boardgame/match_flow";

/** Leave setup and start first champion round (mana drop + marker turns). */
export const start_game_command: command_handler_type = {
    execute(manager) {
        const flow = get_match_flow(manager);
        if (!flow) return;
        if (flow.phase_id !== "setup") return;
        begin_champion_round(manager, flow);
    },
};
