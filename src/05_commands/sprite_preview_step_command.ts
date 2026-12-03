import type { command_handler_type } from "./command_handler";
import { step_sprite_preview } from "../03_helpers/sprite/apply_sprite_preview";

/**
 * payload:
 * - delta: number (e.g. -1 prev, +1 next)
 */
export const sprite_preview_step_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        const delta = typeof payload?.delta === "number" ? payload.delta : 1;
        const previews = manager.query(["sprite_preview", "representation"]);
        for (const e of previews) {
            step_sprite_preview(e, delta);
        }
    },
};
