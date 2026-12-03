import type { command_handler_type } from "./command_handler";
import { find_view_by_name, hide_view, show_view } from "../03_helpers/view/view_helpers";

export const show_world_view_screen_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload || typeof payload.name !== "string") return;
        const name = payload.name;
        if (name !== "map" && name !== "dashboard") return;
        const map = find_view_by_name(manager, "map")?.components.view;
        const dash = find_view_by_name(manager, "dashboard")?.components.view;
        const actions = find_view_by_name(manager, "actions")?.components.view;
        if (name === "map") {
            if (map) show_view(map, true);
            if (dash) hide_view(dash);
        } else {
            if (dash) show_view(dash, true);
            if (map) hide_view(map);
            if (actions) hide_view(actions);
        }
    },
};
