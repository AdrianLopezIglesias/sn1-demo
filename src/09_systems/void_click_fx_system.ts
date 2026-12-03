import type { system_type } from "../02_engine/tick_engine";
import { sim_config } from "../../sim_config";
import { find_view_by_name, is_view_interactable, pick_interactable_view_at } from "../03_helpers/view/view_helpers";

function sync_world_mouse(
    input: {
        mouse: { x: number; y: number };
        world_mouse: { x: number; y: number };
    },
    cam: { x: number; y: number; zoom: number } | undefined,
) {
    if (!cam) {
        input.world_mouse.x = input.mouse.x;
        input.world_mouse.y = input.mouse.y;
        return;
    }
    input.world_mouse.x = input.mouse.x / cam.zoom + cam.x;
    input.world_mouse.y = input.mouse.y / cam.zoom + cam.y;
}

/**
 * Blank/board demo: LMB spawns explosion only when the "main" game View
 * is interactable and is the top View under the cursor.
 */
export const void_click_fx_system: system_type = {
    update(manager) {
        const is_test_fx_lab = manager.query(["test_fx_lab"]).length > 0;
        if (sim_config.mode !== "blank" && sim_config.mode !== "board" && !is_test_fx_lab) {
            return;
        }

        const inputs = manager.query(["keyboard_input"]);
        const queues = manager.query(["command_queue"]);
        if (inputs.length === 0 || queues.length === 0) return;

        const local = inputs[0];
        const input = local.components.keyboard_input!;
        if (!input.pressed.has("Mouse0")) return;

        sync_world_mouse(input, local.components.camera);

        const main = find_view_by_name(manager, "main");
        if (!main?.components.view) return;
        if (!is_view_interactable(main.components.view)) return;

        const top = pick_interactable_view_at(manager, input.mouse.x, input.mouse.y);
        if (!top || top.id !== main.id) return;

        const queue = queues[0].components.command_queue!;
        if (is_test_fx_lab) {
            queue.commands.push({
                action: "display_fire",
                payload: {
                    x: input.world_mouse.x,
                    y: input.world_mouse.y,
                    variant: "campfire",
                    duration_ms: 2200,
                },
            });
            return;
        }
        queue.commands.push({
            action: "display_explosion",
            payload: {
                x: input.world_mouse.x,
                y: input.world_mouse.y,
            },
        });
    },
};
