import type { command_handler_type } from "./command_handler";
import { get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import { spawn_one_mana_chip_on_board } from "../08_spwaners/spawn_board_game";
import { get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export type spawn_board_game_mana_chip_command_type = command_handler_type;

export const spawn_board_game_mana_chip_command: spawn_board_game_mana_chip_command_type = {
    execute(manager, rng) {
        const combat = get_board_game_combat(manager);
        const spawned = spawn_one_mana_chip_on_board(manager, rng, combat?.resource_spawn_weights);
        const events = get_event_queue(manager);
        if (!spawned || !events) return;
        enqueue_registered_event(events, {
            type: "mana_chip_spawned",
            payload: {
                x: spawned.x,
                y: spawned.y,
                color: spawned.color,
            },
        });
    },
};
