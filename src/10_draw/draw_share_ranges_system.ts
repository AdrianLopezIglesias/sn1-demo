// src/10_draw/draw_share_ranges_system.ts
import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { share_hearing_range, share_meet_range } from "../07_data/identities/share";
import { sim_config } from "../../sim_config";

const signal_color = "#7fb2e5";
const action_color = "#f0b45a";
const label_px = 12;

// Around each selected worker: the share signal range (how far she hears her team's wishes, besides her whole room)
// and the share action range (how close a partner counts as "here" when they meet).
export class draw_share_ranges_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        if (!sim_config.draw_share_ranges) return;

        const locals = manager.query(["player_selection"]);
        if (locals.length === 0) return;
        const selected_ids = locals[0].components.player_selection!.selected_entities ?? [];
        if (selected_ids.length === 0) return;

        // Lines and labels keep the same size on screen at any zoom.
        const zoom = this.ctx.getTransform().a || 1;
        const ctx = this.ctx;
        ctx.save();
        ctx.lineWidth = 1.5 / zoom;
        ctx.font = `600 ${label_px / zoom}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";

        for (const id of selected_ids) {
            const worker = manager.get(id);
            if (!worker?.components.location) continue;
            const center = get_entity_center(worker);
            this.draw_ring(center.x, center.y, share_hearing_range, signal_color, [10 / zoom, 8 / zoom], `share signal ${share_hearing_range}`, 0.12, zoom);
            this.draw_ring(center.x, center.y, share_meet_range, action_color, [], `share action ${share_meet_range}`, 0.18, zoom);
        }

        ctx.restore();
    }

    private draw_ring(x: number, y: number, radius: number, color: string, dash: number[], label: string, fill_alpha: number, zoom: number) {
        const ctx = this.ctx;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.globalAlpha = fill_alpha;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = color;
        ctx.setLineDash(dash);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillText(label, x, y - radius - 3 / zoom);
        ctx.globalAlpha = 1;
    }
}
