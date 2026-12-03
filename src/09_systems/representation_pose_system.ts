import type { system_type } from "../02_engine/tick_engine";
import { advance_ellipse_angle, ellipse_offset } from "../03_helpers/math/ellipse_motion";

/**
 * Writes representation.x/y from location, then applies levitating offset.
 * Draw systems should paint representation, not location.
 */
export const representation_pose_system: system_type = {
    update(manager, _rng, _tick, elapsed = 1) {
        for (const e of manager.query(["location", "representation"])) {
            const loc = e.components.location!;
            const rep = e.components.representation!;
            let x = loc.x.value;
            let y = loc.y.value;

            const lev = e.components.levitating;
            if (lev) {
                for (let i = 0; i < elapsed; i++) {
                    lev.angle = advance_ellipse_angle(lev.angle, lev.radius_x, lev.radius_y, lev.period_ticks, lev.edge_slowdown ?? 0.28);
                }
                const offset = ellipse_offset(lev.angle, lev.radius_x, lev.radius_y);
                x += offset.x;
                y += offset.y;
            }

            rep.x = x;
            rep.y = y;
        }
    },
};
