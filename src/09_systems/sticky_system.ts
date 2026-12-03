import type { system_type } from "../02_engine/tick_engine";

/**
 * Sticky children follow parent location + offset (sim layer only).
 * Missing parent -> destroy child.
 */
export const sticky_system: system_type = {
    update(manager) {
        const queues = manager.query(["command_queue"]);
        const queue = queues.length > 0 ? queues[0].components.command_queue! : null;

        for (const child of manager.query(["sticky", "location"])) {
            const sticky = child.components.sticky!;
            const parent = manager.get(sticky.stuck_to_id);

            if (!parent || !parent.components.location) {
                if (queue) {
                    const already = queue.commands.some((c) => c.action === "destroy_entity" && c.payload?.id === child.id);
                    if (!already) {
                        queue.commands.push({
                            action: "destroy_entity",
                            payload: { id: child.id },
                        });
                    }
                }
                continue;
            }

            const parent_loc = parent.components.location!;
            const loc = child.components.location!;
            loc.x.set(parent_loc.x.value + sticky.offset_x);
            loc.y.set(parent_loc.y.value + sticky.offset_y);
        }
    },
};
