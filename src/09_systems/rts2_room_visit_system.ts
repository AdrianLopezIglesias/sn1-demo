import type { system_type } from "../02_engine/tick_engine";
import { get_entity_center } from "../03_helpers/math/geometry";
import { section_id_at_world } from "../03_helpers/rts2/rts2_region_lookup";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";

// Once a run (every second of game time at 1x), each living worker notes the room she stands in.
// The counts feed the room heatmap: the more looks, the more time she spends there.
export const rts2_room_visit_system: system_type = {
    update(manager) {
        for (const unit of manager.query(["rts2_stats", "location"])) {
            if (unit.components.controllable) continue;
            if (unit_is_dead(unit)) continue;
            const c = get_entity_center(unit);
            const room_id = section_id_at_world(manager, c.x, c.y);
            if (room_id === null) continue;
            const stats = unit.components.rts2_stats!;
            const visits = stats.room_visits ?? {};
            visits[room_id] = (visits[room_id] ?? 0) + 1;
            stats.room_visits = visits;
        }
    },
};
