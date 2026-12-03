import type { command_handler_type } from "./command_handler";
import { get_match_flow } from "../03_helpers/boardgame/match_flow";
import { find_champion, is_board_game_frozen } from "../03_helpers/boardgame/get_board_game_combat";
import { enqueue_command, get_command_queue, get_event_queue } from "../03_helpers/dispatch/queue_helpers";
import { enqueue_registered_event } from "../06_events/event_registry";

export const finish_turn_command: command_handler_type = {
    execute(manager) {
        const flow = get_match_flow(manager);
        if (!flow) return;
        if (flow.phase_id !== "main") return;
        if (is_board_game_frozen(manager)) return;
        if (flow.active_marker_piece_id == null) return;

        const events = get_event_queue(manager);
        const commands = get_command_queue(manager);
        if (!events || !commands) return;
        const ending =
            events.active_event?.type === "marker_turn_ended" ||
            events.events.some((event) => event.type === "marker_turn_ended") ||
            commands.commands.some((command) => command.action === "advance_marker_turn");
        if (ending) return;

        const piece = manager.get(flow.active_marker_piece_id)?.components.board_game_piece;
        const champ = piece?.champion_id ? find_champion(manager, piece.champion_id) : undefined;
        enqueue_registered_event(events, {
            type: "marker_turn_ended",
            payload: { champion_name: champ?.name ?? "" },
        });
        enqueue_command(commands, { action: "advance_marker_turn", payload: {} });
    },
};
