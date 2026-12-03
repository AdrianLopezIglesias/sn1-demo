import type { system_type } from "../02_engine/tick_engine";
import { rts2_clock } from "../03_helpers/rts2/rts2_clock";
import { advance_seasons, ensure_rts2_seasons } from "../03_helpers/rts2/rts2_seasons";

// Keeps the world's season calendar rolled up to the current cycle.
export const rts2_season_system: system_type = {
    update(manager, rng, tick) {
        if (manager.query(["rts2_dock"]).length === 0) return;
        advance_seasons(ensure_rts2_seasons(manager), rng, rts2_clock(tick).cycle);
    },
};
