import type { command_handler_type } from "./command_handler";
import { is_fire_variant_id } from "../01_types/components/fx_fire_component";
import { resolve_fire_colors } from "../03_helpers/fx/fire_color";

export const set_fire_colors_command: command_handler_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const colors = resolve_fire_colors(payload.colors) ?? resolve_fire_colors(payload.preset);
        if (!colors) return;

        const variant = is_fire_variant_id(payload?.variant) ? payload.variant : undefined;

        for (const e of manager.query(["fx_fire"])) {
            const fx = e.components.fx_fire!;
            if (variant && fx.variant !== variant) continue;
            fx.colors = colors;
        }

        for (const e of manager.query(["test_fx_lab"])) {
            e.components.test_fx_lab!.colors = colors;
        }
    },
};
