import type { command_handler_type } from "./command_handler";
import { request_scene_reload } from "../03_helpers/scene/scene_reload";

export const reload_scene_command: command_handler_type = {
    execute() {
        request_scene_reload();
    },
};
