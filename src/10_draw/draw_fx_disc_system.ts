import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { get_asset_image } from "../12_assets/asset_registry";

export class draw_fx_disc_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        for (const e of manager.query(["location", "fx_disc"])) {
            const loc = e.components.location!;
            const fx = e.components.fx_disc!;
            const age = tick - fx.created_at_tick;
            if (age < 0 || age >= fx.duration_ticks) continue;
            const remaining = fx.duration_ticks - age;
            const fade = fx.fade_out_ticks > 0 && remaining < fx.fade_out_ticks ? remaining / fx.fade_out_ticks : 1;
            if (fade <= 0.02) continue;
            const x = loc.x.value;
            const y = loc.y.value;
            const portrait = fx.icon_asset_id ? get_asset_image(fx.icon_asset_id) : null;
            this.ctx.save();
            this.ctx.globalAlpha = fade;
            this.ctx.beginPath();
            this.ctx.arc(x, y, fx.radius, 0, Math.PI * 2);
            if (portrait) {
                this.ctx.save();
                this.ctx.clip();
                const side = fx.radius * 2;
                this.ctx.drawImage(portrait, x - fx.radius, y - fx.radius, side, side);
                this.ctx.restore();
            } else {
                this.ctx.fillStyle = fx.fill_color;
                this.ctx.fill();
                this.ctx.fillStyle = "rgba(255,255,255,0.22)";
                this.ctx.beginPath();
                this.ctx.arc(x - fx.radius * 0.27, y - fx.radius * 0.33, fx.radius * 0.33, 0, Math.PI * 2);
                this.ctx.fill();
            }
            this.ctx.beginPath();
            this.ctx.arc(x, y, fx.radius, 0, Math.PI * 2);
            this.ctx.strokeStyle = fx.stroke_color;
            this.ctx.lineWidth = fx.stroke_width;
            this.ctx.stroke();
            this.ctx.strokeStyle = "rgba(255,255,255,0.55)";
            this.ctx.lineWidth = 4;
            this.ctx.stroke();
            this.ctx.restore();
        }
    }
}
