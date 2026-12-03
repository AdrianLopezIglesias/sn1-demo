import type { entity_type } from "../../01_types/entity";
import { sees_entity } from "./rts2_sight";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { harvest_call_memory_ticks, harvest_call_range } from "../../07_data/identities/harvest_call";
import { unit_is_dead } from "../hp/unit_is_dead";
import { distance, get_entity_center } from "../math/geometry";

// The spawner she is heading to, or null when she is not heading to a spawner.
function called_spawner_id(entity: entity_type): number | null {
    const goal = entity.components.goal;
    if (goal?.type !== "pickMana" || goal.target_id == null) return null;
    return goal.target_id;
}

// Every worker heading to a spawner calls it out. Each living teammate within the call range hears it,
// if the caller stands in a room she has explored.
export function run_harvest_calls(manager: entity_manager_definition, tick: number): void {
    const callers = manager.query(["team", "goal", "location"]).filter((worker) => !unit_is_dead(worker));
    const listeners = manager.query(["team", "mana", "location"]).filter((worker) => !unit_is_dead(worker));
    for (const caller of callers) {
        const target_id = called_spawner_id(caller);
        if (target_id === null) continue;
        const target = manager.get(target_id);
        if (target?.components.rts2_mana_generator === undefined) continue;
        const team_id = caller.components.team?.id;
        const from = get_entity_center(caller);
        for (const listener of listeners) {
            if (listener.id === caller.id) continue;
            if (listener.components.team?.id !== team_id) continue;
            const to = get_entity_center(listener);
            if (distance(from.x, from.y, to.x, to.y) > harvest_call_range) continue;
            // She only hears a caller who stands in a room she has explored (or between rooms).
            if (!sees_entity(manager, listener, caller)) continue;
            listener.components.harvest_calls ??= { heard: {} };
            listener.components.harvest_calls.heard[caller.id] = { target_id, tick };
        }
    }
}

// The spawners teammates told her they are heading to, from calls she heard recently.
// Her own spawner never counts as claimed: a claim tells newcomers to go elsewhere, it never chases off a worker already on her way.
// Without this, ten workers heading to one spawner each hear the others' calls, all leave for the next free one, and rotate forever.
// Forgotten calls are removed as she reads them.
export function heard_claimed_ids(entity: entity_type, tick: number): number[] {
    const heard = entity.components.harvest_calls?.heard;
    if (heard === undefined) return [];
    const own_target_id = called_spawner_id(entity);
    const claimed_ids: number[] = [];
    for (const caller_id of Object.keys(heard)) {
        const call = heard[Number(caller_id)];
        if (tick - call.tick > harvest_call_memory_ticks) {
            delete heard[Number(caller_id)];
            continue;
        }
        if (call.target_id === own_target_id) continue;
        claimed_ids.push(call.target_id);
    }
    return claimed_ids;
}
