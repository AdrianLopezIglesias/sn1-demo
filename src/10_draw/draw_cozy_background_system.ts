import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { sim_config } from "../../sim_config";

/** Warm dungeon wash instead of pure black. */
export class draw_cozy_background_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(_manager: entity_manager_definition): void {
        const w = this.ctx.canvas.width;
        const h = this.ctx.canvas.height;

        if (!sim_config.attention.enabled) {
            this.ctx.fillStyle = "black";
            this.ctx.fillRect(0, 0, w, h);
            return;
        }

        const g = this.ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, "#1a1814");
        g.addColorStop(0.5, "#161410");
        g.addColorStop(1, "#12100e");
        this.ctx.fillStyle = g;
        this.ctx.fillRect(0, 0, w, h);
    }
}
