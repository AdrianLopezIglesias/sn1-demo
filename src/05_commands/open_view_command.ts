import type { command_handler_type } from "./command_handler";
import { find_view_by_name, hide_view, show_view } from "../03_helpers/view/view_helpers";

/**
 * payload:
 * - name: string (view to open)
 * - deactivate_main?: boolean (default true)
 */
export const open_view_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.name !== "string") return;

        const target = find_view_by_name(manager, payload.name);
        if (!target?.components.view) return;

        const deactivate_main = payload.deactivate_main !== false;
        if (deactivate_main) {
            const main = find_view_by_name(manager, "main");
            if (main?.components.view) {
                main.components.view.active = false;
            }
        }

        show_view(target.components.view, true);
    },
};
