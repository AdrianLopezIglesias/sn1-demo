import { type system_type } from "../02_engine/tick_engine";

export const drag_system: system_type = {
    update(manager) {
        const inputs = manager.query(["keyboard_input"]);
        const queues = manager.query(["command_queue"]);
        if (!inputs.length || !queues.length) return;

        const input = inputs[0].components.keyboard_input!;
        const queue = queues[0].components.command_queue!;

        const is_held = input.held.has("Mouse0");
        const just_released = input.released.has("Mouse0");
        const just_pressed = input.pressed.has("Mouse0");

        const draggables = manager.query(["location", "size", "draggable"]);
        let grabbed_this_frame = false;

        // Iterate backwards to grab the top-most item first
        for (let i = draggables.length - 1; i >= 0; i--) {
            const item = draggables[i];
            const loc = item.components.location!;
            const size = item.components.size!;
            const drag = item.components.draggable!;

            if (drag.is_dragged) {
                if (is_held) {
                    loc.x.set(input.world_mouse.x - drag.offset_x); // <-- Updated
                    loc.y.set(input.world_mouse.y - drag.offset_y); // <-- Updated
                }

                if (just_released) {
                    drag.is_dragged = false;
                    queue.commands.push({
                        action: "entity-dropped",
                        payload: { id: item.id, x: loc.x.value, y: loc.y.value },
                    });
                }
            } else {
                const in_x = input.world_mouse.x >= loc.x.value && input.world_mouse.x <= loc.x.value + size.width; // <-- Updated
                const in_y = input.world_mouse.y >= loc.y.value && input.world_mouse.y <= loc.y.value + size.height; // <-- Updated

                if (just_pressed && in_x && in_y && !grabbed_this_frame) {
                    drag.is_dragged = true;
                    drag.initial_x = loc.x.value;
                    drag.initial_y = loc.y.value;
                    drag.offset_x = input.world_mouse.x - loc.x.value; // <-- Updated
                    drag.offset_y = input.world_mouse.y - loc.y.value; // <-- Updated
                    grabbed_this_frame = true;
                }
            }
        }
    },
};
