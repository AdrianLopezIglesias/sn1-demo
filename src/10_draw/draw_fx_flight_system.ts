import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { clamp } from "../03_helpers/math/clamp";

export class draw_fx_flight_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        for (const e of manager.query(["fx_flight"])) {
            const fx = e.components.fx_flight!;
            const age = tick - fx.created_at_tick;
            if (age < 0 || age >= fx.duration_ticks) continue;
            const t = clamp(age / fx.duration_ticks, 0, 1);
            const ease = t * t;
            const x = fx.from_x + (fx.to_x - fx.from_x) * ease;
            const y = fx.from_y + (fx.to_y - fx.from_y) * ease;
            const size = fx.size - t * (fx.size * 0.35);
            this.ctx.save();
            this.ctx.globalAlpha = 1 - t * 0.2;
            this.ctx.fillStyle = fx.color;
            this.ctx.beginPath();
            this.ctx.moveTo(x, y - size);
            this.ctx.lineTo(x + size * 0.75, y);
            this.ctx.lineTo(x, y + size);
            this.ctx.lineTo(x - size * 0.75, y);
            this.ctx.closePath();
            this.ctx.fill();
            this.ctx.strokeStyle = "rgba(255,255,255,0.7)";
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.restore();
        }
    }
}
