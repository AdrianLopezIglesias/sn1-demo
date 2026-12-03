import { type system_type } from "../02_engine/tick_engine";

export const animal_movement_system: system_type = {
    update(manager) {
        const units = manager.query(["action", "location"]);

        for (const unit of units) {
            const action = unit.components.action!;
            const loc = unit.components.location!;

            if (action.type !== "walk") continue;
            if (action.distance_left <= 0) continue;

            const step = Math.min(action.speed, action.distance_left);

            loc.x.set(loc.x.value + action.direction.x * step);
            loc.y.set(loc.y.value + action.direction.y * step);

            action.distance_left -= step;
        }
    },
};
