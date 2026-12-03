import type { command_handler_type } from "./command_handler";
import { confirm_board_game_cast, confirm_board_game_cast_location } from "../03_helpers/boardgame/try_board_game_cast";

export const confirm_board_game_cast_command: command_handler_type = {
    execute(manager, rng, _tick, payload) {
        if (!payload) return;
        if (typeof payload.target_section_id === "string") {
            confirm_board_game_cast_location(manager, rng, payload.target_section_id);
            return;
        }
        if (typeof payload.target_champion_id !== "string") return;
        confirm_board_game_cast(manager, rng, payload.target_champion_id);
    },
};
