import type { system_type } from "../02_engine/tick_engine";
import { expire_modifiers } from "../03_helpers/rts2/rts2_modifiers";

export const rts2_modifier_system: system_type = {
    update(manager, _rng, tick) {
        if (manager.query(["rts2_dock"]).length === 0) return;
        for (const unit of manager.query(["has_modifiers"])) {
            expire_modifiers(unit, tick);
        }
    },
};
