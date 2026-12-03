// src/10_draw/draw_awareness_highlight_system_definition.ts
import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";
import { sim_config } from "../../sim_config";

export class draw_awareness_highlight_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const locals = manager.query(["player_selection"]);
        if (locals.length === 0) return;

        const selected_ids = locals[0].components.player_selection!.selected_entities;
        if (selected_ids.length === 0) return;

        for (const id of selected_ids) {
            // Draw yellow triangle for the selected unit itself
            this.draw_triangles(manager, new Set([id]), "rgba(255, 255, 0, 0.8)");

            // Only skip drawing enemy/ally awareness if toggled off
            if (!sim_config.draw_awareness) continue;

            const selected = manager.query(["awareness"]).find((e) => e.id === id);
            if (!selected) continue;

            const awareness = selected.components.awareness!;

            this.draw_triangles(manager, awareness.known_enemies, "rgba(255, 0, 0, 0.4)");
            this.draw_triangles(manager, awareness.known_allies, "rgba(0, 255, 0, 0.4)");
        }
    }

    private draw_triangles(manager: entity_manager_definition, entities: Set<number>, fill_color: string) {
        for (const target_id of entities) {
            const target = manager.query(["location", "collision"]).find((e) => e.id === target_id);
            if (!target) continue;

            const col = target.components.collision!;
            const center = get_entity_center(target);

            const c_x = center.x;
            const c_y = center.y - (col.shape === "circle" ? col.radius : col.height / 2) - 10;

            this.ctx.fillStyle = fill_color;
            this.ctx.strokeStyle = "black";
            this.ctx.lineWidth = 1.5;

            this.ctx.beginPath();
            this.ctx.moveTo(c_x, c_y);
            this.ctx.lineTo(c_x - 8, c_y - 10);
            this.ctx.lineTo(c_x + 8, c_y - 10);
            this.ctx.closePath();

            this.ctx.fill();
            this.ctx.stroke();
        }
    }
}
