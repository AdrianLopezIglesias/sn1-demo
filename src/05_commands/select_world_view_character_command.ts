import type { command_handler_type } from "./command_handler";
import { find_view_by_name } from "../03_helpers/view/view_helpers";

export const select_world_view_character_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.actor_id !== "string") return;
        const actor_id = payload.actor_id;
        for (const e of manager.query(["world_view", "board_game_piece"])) {
            e.components.board_game_piece!.is_selected = e.components.board_game_piece!.champion_id === actor_id;
        }
        const dash = find_view_by_name(manager, "dashboard");
        if (dash?.components.character_detail) {
            dash.components.character_detail.mode = "main";
            dash.components.character_detail.path = [];
        }
    },
};
