import type { system_type } from "../02_engine/tick_engine";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { rts2_unit_rows } from "../03_helpers/rts2/rts2_unit_rows";

// The run opens with a worker already selected, so her page (needs, skills, trades) is on screen from the first frame.
// Once only: after that the selection is the player's, and clearing it stays cleared.
export function create_rts2_start_selection_system(): system_type {
    let done = false;
    return {
        update(manager) {
            if (done) return;
            const selection = manager.query(["keyboard_input", "player_selection"])[0]?.components.player_selection;
            const commands = get_command_queue(manager);
            if (!selection || !commands) return;
            if ((selection.selected_entities ?? []).length > 0) {
                done = true;
                return;
            }
            const first = rts2_unit_rows(manager)[0];
            if (!first) return;
            enqueue_command(commands, { action: "select_unit", payload: { ids: [first.unit_id] } });
            done = true;
        },
    };
}
