import type { system_type } from "../02_engine/tick_engine";
import { step_fire } from "../03_helpers/fx/step_fire";

export const fx_fire_system: system_type = {
    update(manager, _rng, tick, elapsed = 1) {
        for (const e of manager.query(["fx_fire"])) {
            step_fire(e.components.fx_fire!, tick, elapsed);
        }
    },
};
