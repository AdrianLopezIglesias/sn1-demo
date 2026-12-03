import type { command_handler_type } from "./command_handler";
import { find_champion, find_champion_marker } from "../03_helpers/boardgame/get_board_game_combat";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";

export type transport_champion_command_type = command_handler_type;

export const transport_champion_command: transport_champion_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.champion_id !== "string") return;
        if (typeof payload.section_id !== "string") return;
        const champ = find_champion(manager, payload.champion_id);
        const marker = find_champion_marker(manager, payload.champion_id);
        if (!champ || champ.life_points <= 0 || !marker) return;

        const commands = get_command_queue(manager);
        if (!commands) return;
        enqueue_command(commands, {
            action: "place_board_game_piece",
            payload: {
                piece_id: marker.id,
                section_id: payload.section_id,
                actor: "system",
                travel: false,
                fx: false,
                skip_policy: true,
            },
        });
    },
};
