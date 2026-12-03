import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import { rts2_hours_to_ticks } from "../03_helpers/rts2/rts2_clock";
import { curiosity_gain, curiosity_gain_hours } from "../07_data/identities/sight";

// Every curiosity_gain_hours of game time, each living worker with sight gains curiosity_gain curiosity.
// The count of whole periods since the start is kept per world, so each period pays out once, whatever the system's interval.
const last_period = new WeakMap<entity_manager_definition, number>();

export const rts2_curiosity_system: system_type = {
    update(manager, _rng, tick) {
        const period = Math.floor(tick / rts2_hours_to_ticks(curiosity_gain_hours));
        const last = last_period.get(manager);
        last_period.set(manager, period);
        if (last === undefined || period <= last) return;
        const periods = period - last;
        for (const worker of manager.query(["rts2_sight", "mana"])) {
            if (unit_is_dead(worker)) continue;
            const bag = worker.components.mana!;
            bag.curiosity = (bag.curiosity ?? 0) + curiosity_gain * periods;
        }
    },
};
