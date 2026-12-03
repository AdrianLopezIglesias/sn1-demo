import type { command_handler_type } from "./command_handler";
import { find_view_by_name, hide_view } from "../03_helpers/view/view_helpers";

/**
 * payload:
 * - name: string (view to close)
 * - activate_main?: boolean (default true)
 */
export const close_view_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.name !== "string") return;

        const target = find_view_by_name(manager, payload.name);
        if (!target?.components.view) return;

        hide_view(target.components.view);

        const activate_main = payload.activate_main !== false;
        if (activate_main) {
            const main = find_view_by_name(manager, "main");
            if (main?.components.view) {
                main.components.view.displaying = true;
                main.components.view.active = true;
            }
        }
    },
};
