import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { clamp } from "../03_helpers/math/clamp";

function ease_out_cubic(t: number): number {
    const u = 1 - t;
    return 1 - u * u * u;
}

function alpha_for_age(age: number, duration_ticks: number, fade_in_ticks: number, fade_out_ticks: number): number {
    if (age < 0 || age >= duration_ticks) return 0;

    const fade_in = Math.min(fade_in_ticks, duration_ticks);
    if (fade_in > 0 && age < fade_in) {
        return age / fade_in;
    }

    const fade_out = Math.min(fade_out_ticks, duration_ticks);
    const fade_out_start = duration_ticks - fade_out;
    if (fade_out > 0 && age >= fade_out_start) {
        return 1 - (age - fade_out_start) / fade_out;
    }

    return 1;
}

export class draw_fx_float_text_system_definition implements system_type {
    constructor(
        private ctx: CanvasRenderingContext2D,
        private overlay_only = false,
    ) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        for (const e of manager.query(["location", "fx_float_text"])) {
            const loc = e.components.location!;
            const fx = e.components.fx_float_text!;
            if (this.overlay_only !== !!fx.overlay) continue;

            const age = tick - fx.created_at_tick;
            if (age < 0) continue;

            const alpha = alpha_for_age(age, fx.duration_ticks, fx.fade_in_ticks, fx.fade_out_ticks);
            if (alpha <= 0.02) continue;

            const rise_t = clamp(age / fx.rise_ticks, 0, 1);
            const y = loc.y.value - ease_out_cubic(rise_t) * fx.rise_distance;
            const x = loc.x.value;

            this.ctx.save();
            this.ctx.globalAlpha = alpha;
            this.ctx.font = `bold ${fx.font_size}px system-ui, sans-serif`;
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "middle";
            this.ctx.lineJoin = "round";
            this.ctx.lineWidth = Math.max(2, fx.font_size * 0.12);
            this.ctx.strokeStyle = "rgba(0,0,0,0.75)";
            this.ctx.fillStyle = fx.color;
            this.ctx.strokeText(fx.text, x, y);
            this.ctx.fillText(fx.text, x, y);
            this.ctx.restore();
        }
    }
}
