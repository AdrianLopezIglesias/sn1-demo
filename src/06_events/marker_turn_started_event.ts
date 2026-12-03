import type { event_handler_type } from "./event_handler";
import { spawn_message_prompt } from "../03_helpers/boardgame/message_prompt";
import { focus_camera_on_world_point } from "../03_helpers/boardgame/board_camera";
import { find_champion_marker } from "../03_helpers/boardgame/get_board_game_combat";

export const marker_turn_started_event: event_handler_type = {
    cinema: false,
    kind: "immediate",
    attention_ticks: 0,
    handle(manager, _rng, tick, payload) {
        const name = payload && typeof payload.champion_name === "string" ? payload.champion_name : "";
        const champion_id = payload && typeof payload.champion_id === "string" ? payload.champion_id : "";
        if (champion_id) {
            const marker = find_champion_marker(manager, champion_id);
            const loc = marker?.components.location;
            if (loc) focus_camera_on_world_point(manager, loc.x.value, loc.y.value);
        }
        if (!name) return;
        spawn_message_prompt(manager, {
            tick,
            text: `${name} turn`,
        });
    },
};
