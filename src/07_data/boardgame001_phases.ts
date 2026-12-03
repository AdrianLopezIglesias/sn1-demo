import type { phase_definition_type } from "../01_types/boardgame/phase_types";
import { sim_config } from "../../sim_config";

/**
 * setup -> mana_drop (1) -> main (marker turns) -> mana_drop -> main ...
 */
export const boardgame001_phases: Record<string, phase_definition_type> = {
    setup: {
        id: "setup",
        next_phase_id: "mana_discovery",
        uses_priority: false,
    },
    mana_discovery: {
        id: "mana_discovery",
        next_phase_id: "main",
        uses_priority: false,
    },
    main: {
        id: "main",
        next_phase_id: "mana_discovery",
        uses_priority: true,
    },
};

export const boardgame001_initial_phase_id = "setup";

export const marker_action_points = 3;

export function mana_drop_count(): number {
    if (sim_config.mode === "boardgame-003") {
        return sim_config.boardgame003?.mana_drop ?? 1;
    }
    return sim_config.boardgame.mana_drop ?? 1;
}
