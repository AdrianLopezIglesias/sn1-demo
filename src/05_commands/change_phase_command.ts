import type { command_handler_type } from "./command_handler";
import type { phase_id_type } from "../01_types/boardgame/phase_types";
import { apply_phase_change, get_match_flow } from "../03_helpers/boardgame/match_flow";

/**
 * Change match phase.
 * Payload: { phase_id?: string } — omit to use CurrentPhase.next_phase_id.
 */
export const change_phase_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        const flow = get_match_flow(manager);
        if (!flow) return;

        const target = payload && typeof payload.phase_id === "string" ? (payload.phase_id as phase_id_type) : undefined;

        apply_phase_change(manager, flow, target, _rng);
    },
};
