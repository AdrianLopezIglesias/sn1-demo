import type { command_handler_type } from "./command_handler";
import { current_player_id, get_match_flow, peek_top_effect, pop_top_effect } from "../03_helpers/boardgame/match_flow";

/**
 * Priority holder accepts top stack effect -> enqueue resolve command.
 * Payload: { player_id?: string } optional identity check (hotseat uses priority).
 */
export const accept_stack_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        const flow = get_match_flow(manager);
        if (!flow) return;

        const top = peek_top_effect(flow);
        if (!top) return;
        if (!flow.priority_player_id) return;
        if (flow.priority_player_id === top.issuer_player_id) return;

        if (payload && typeof payload.player_id === "string" && payload.player_id !== flow.priority_player_id) {
            return;
        }

        pop_top_effect(flow);
        flow.priority_player_id = current_player_id(flow);

        if (top.kind === "place_board_game_piece") {
            const piece_id = top.payload.piece_id;
            if (typeof piece_id === "number") {
                const piece_ent = manager.get(piece_id);
                if (piece_ent?.components.levitating) {
                    delete piece_ent.components.levitating;
                }
            }

            const queues = manager.query(["command_queue"]);
            const queue = queues[0]?.components.command_queue;
            if (!queue) return;

            queue.commands.push({
                action: "place_board_game_piece",
                payload: { ...top.payload },
            });
        }
    },
};
