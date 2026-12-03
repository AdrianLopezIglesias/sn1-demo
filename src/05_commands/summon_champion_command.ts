import type { command_handler_type } from "./command_handler";
import { spawn_summoned_champion } from "../08_spwaners/spawn_summoned_champion";

export type summon_champion_command_type = command_handler_type;

export const summon_champion_command: summon_champion_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.caster_champion_id !== "string") return;
        if (typeof payload.template_id !== "string") return;
        spawn_summoned_champion(manager, payload.caster_champion_id, payload.template_id);
    },
};
