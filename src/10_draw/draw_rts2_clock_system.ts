import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rts2_clock } from "../03_helpers/rts2/rts2_clock";
import { rts2_dock_clock_rect, rts2_dock_rect } from "../03_helpers/rts2/rts2_dock_layout";
import { is_missing } from "../03_helpers/sn1/is";
import { active_season_ids } from "../03_helpers/rts2/rts2_seasons";

function pad2(n: number): string {
    return n < 10 ? `0${n}` : String(n);
}

// The clock lives at the right end of the dock's tab row.
export class draw_rts2_clock_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        const dock_entity = manager.query(["rts2_dock"])[0];
        if (is_missing(dock_entity)) {
            return;
        }
        const clock = rts2_clock(tick);
        const dock = rts2_dock_rect(this.ctx.canvas.width, this.ctx.canvas.height);
        const { x, y, w, h } = rts2_dock_clock_rect(dock);

        this.ctx.save();
        this.ctx.fillStyle = "rgba(12, 10, 9, 0.92)";
        this.ctx.fillRect(x, y, w, h);
        this.ctx.strokeStyle = "#6a5a48";
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, w, h);

        this.ctx.textBaseline = "middle";
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 14px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.fillText(`${pad2(clock.hour)}:${pad2(clock.minute)}`, x + 8, y + h / 2 - 2);

        this.ctx.fillStyle = "#9a8a78";
        this.ctx.font = "10px sans-serif";
        this.ctx.textAlign = "right";
        const seasons = active_season_ids(manager, clock.cycle);
        const season_label = seasons.length > 0 ? ` · ${seasons.join(", ")}` : "";
        this.ctx.fillText(`cycle ${clock.cycle}${season_label}`, x + w - 8, y + h / 2 - 2);

        const bar_x = x + 6;
        const bar_y = y + h - 5;
        const bar_w = w - 12;
        this.ctx.fillStyle = "#1c1814";
        this.ctx.fillRect(bar_x, bar_y, bar_w, 2);
        this.ctx.fillStyle = "#c8b090";
        this.ctx.fillRect(bar_x, bar_y, Math.max(0, bar_w * clock.progress), 2);
        this.ctx.restore();
    }
}
