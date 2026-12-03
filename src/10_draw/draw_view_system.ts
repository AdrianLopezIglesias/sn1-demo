import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { get_displaying_views_sorted } from "../03_helpers/view/view_helpers";

/** Draws solid chrome (fill/border) for displaying views that request it. */
export class draw_view_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const views = get_displaying_views_sorted(manager);
        for (const e of views) {
            const v = e.components.view!;
            if (!v.draw_chrome) continue;

            this.ctx.save();
            this.ctx.globalAlpha = 1;
            this.ctx.globalCompositeOperation = "source-over";

            // Solid panel fill (fully opaque).
            this.ctx.fillStyle = v.background || "#000000";
            this.ctx.fillRect(v.x, v.y, v.width, v.height);

            // Optional drag bar strip at top (slightly lighter so it is visible).
            if (v.draggable && v.drag_bar_height > 0) {
                this.ctx.fillStyle = "#1a1a1a";
                this.ctx.fillRect(v.x, v.y, v.width, Math.min(v.drag_bar_height, v.height));
            }

            this.ctx.strokeStyle = v.border || "#ffffff";
            this.ctx.lineWidth = 3;
            this.ctx.strokeRect(v.x + 1.5, v.y + 1.5, v.width - 3, v.height - 3);

            this.ctx.restore();
        }
    }
}
