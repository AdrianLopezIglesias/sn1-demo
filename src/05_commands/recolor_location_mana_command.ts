import type { command_handler_type } from "./command_handler";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { recolor_location_mana } from "../03_helpers/boardgame/recolor_location_mana";

export type recolor_location_mana_command_type = command_handler_type;

export const recolor_location_mana_command: recolor_location_mana_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.from !== "string" || typeof payload.to !== "string") {
            return;
        }
        recolor_location_mana(
            manager,
            payload.champion_id,
            payload.from as board_game_mana_color_type,
            payload.to as board_game_mana_color_type,
        );
    },
};
