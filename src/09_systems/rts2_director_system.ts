import type { system_type } from "../02_engine/tick_engine";
import { get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { refresh_rts2_spatial_cache } from "../03_helpers/rts2/rts2_spatial_cache";
import { director } from "./director/director";
import { team_director_profile } from "./director/director_helpers";

export const rts2_director_system: system_type = {
    update(manager) {
        const commands = get_command_queue(manager);
        if (!commands) return;
        refresh_rts2_spatial_cache(manager);
        const teams = new Set<string>();
        for (const base of manager.query(["controllable"])) {
            const owner = base.components.controllable!.owner;
            if (owner) teams.add(owner);
        }
        for (const team_id of teams) {
            const profile = team_director_profile(manager, team_id);
            const steps = director.packs[profile];
            for (const step_id of steps) {
                director.instructions[step_id].execute(manager, team_id, commands);
            }
        }
    },
};
