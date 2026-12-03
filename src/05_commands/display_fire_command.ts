import type { command_handler_type } from "./command_handler";
import { is_fire_variant_id } from "../01_types/components/fx_fire_component";
import { resolve_fire_colors } from "../03_helpers/fx/fire_color";
import { spawn_fx_fire } from "../08_spwaners/spawn_fx_fire";

export const display_fire_command: command_handler_type = {
    execute(manager, _rng, tick, payload) {
        if (!payload) return;
        const x = payload.x;
        const y = payload.y;
        if (typeof x !== "number" || typeof y !== "number") return;

        const variant = is_fire_variant_id(payload.variant) ? payload.variant : "campfire";
        const size = typeof payload.size === "number" ? payload.size : undefined;
        const intensity = typeof payload.intensity === "number" ? payload.intensity : undefined;
        const speed = typeof payload.speed === "number" ? payload.speed : undefined;
        const duration_ms = typeof payload.duration_ms === "number" ? payload.duration_ms : 2200;
        const lab = manager.query(["test_fx_lab"])[0]?.components.test_fx_lab;
        const colors = resolve_fire_colors(payload.colors) ?? resolve_fire_colors(payload.preset) ?? lab?.colors;

        spawn_fx_fire(manager, {
            x,
            y,
            tick,
            variant,
            colors,
            size,
            intensity,
            speed,
            duration_ms,
        });
    },
};
