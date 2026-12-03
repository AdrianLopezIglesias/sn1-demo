import { type system_type } from "../02_engine/tick_engine";
import { is_entity_view_interactable } from "../03_helpers/view/view_helpers";

export const ui_system: system_type = {
    update(manager) {
        const inputs = manager.query(["keyboard_input"]);
        const queues = manager.query(["command_queue"]);
        if (!inputs.length || !queues.length) return;

        const input = inputs[0].components.keyboard_input!;
        const queue = queues[0].components.command_queue!;
        const is_clicking = input.pressed.has("Mouse0");

        const buttons = manager.query(["location", "size", "button"]);

        for (const btn of buttons) {
            const loc = btn.components.location!;
            const size = btn.components.size!;
            const btn_state = btn.components.button!;

            if (btn_state.timer_ticks > 0) {
                btn_state.timer_ticks -= 1;
                if (btn_state.timer_ticks <= 0 && btn_state.type === "one-time") {
                    btn_state.state = "default";
                }
            }

            if (!is_entity_view_interactable(manager, btn)) continue;

            const in_x = input.mouse.x >= loc.x.value && input.mouse.x <= loc.x.value + size.width;
            const in_y = input.mouse.y >= loc.y.value && input.mouse.y <= loc.y.value + size.height;

            if (in_x && in_y && is_clicking && btn_state.state !== "disabled") {
                queue.commands.push({
                    action: btn_state.action,
                    payload: btn_state.payload,
                });

                if (btn_state.type === "one-time") {
                    btn_state.state = "disabled";
                    btn_state.timer_ticks = btn_state.cooldown_ticks;
                } else if (btn_state.type === "toggle") {
                    btn_state.state = btn_state.state === "active" ? "default" : "active";
                }
            }
        }
    },
};
