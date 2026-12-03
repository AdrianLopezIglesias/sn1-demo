// src/10_draw/draw_waypoints_system_definition.ts
import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { sim_config } from "../../sim_config";

export class draw_waypoints_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const locals = manager.query(["player_selection"]);
        const selected_ids = locals.length > 0 ? locals[0].components.player_selection!.selected_entities : [];

        const units = manager.query(["location", "path"]);

        for (const unit of units) {
            const is_selected = selected_ids.includes(unit.id);

            // Draw if debug is globally on, OR if the unit is selected
            if (!sim_config.debug_waypoints && !is_selected) continue;

            const path = unit.components.path!;

            if (!path.waypoints || path.waypoints.length === 0) continue;
            if (path.current_index >= path.waypoints.length) continue;

            const center = get_entity_center(unit);

            this.ctx.beginPath();
            this.ctx.moveTo(center.x, center.y);

            this.ctx.strokeStyle = "rgba(0, 255, 0, 0.5)";
            this.ctx.lineWidth = 2;
            this.ctx.setLineDash([5, 5]);

            for (let i = path.current_index; i < path.waypoints.length; i++) {
                const wp = path.waypoints[i];
                this.ctx.lineTo(wp.x, wp.y);
            }

            this.ctx.stroke();
            this.ctx.setLineDash([]);

            this.ctx.fillStyle = "rgba(0, 255, 0, 0.8)";
            for (let i = path.current_index; i < path.waypoints.length; i++) {
                const wp = path.waypoints[i];
                this.ctx.beginPath();
                this.ctx.arc(wp.x, wp.y, 3, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }
}
