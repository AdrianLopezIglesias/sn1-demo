// src/10_draw/draw_selection_box_system_definition.ts
import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class draw_selection_box_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const players = manager.query(["player_selection"]);
        if (players.length === 0) return;

        const selection = players[0].components.player_selection!;
        if (!selection.selection_box?.active) return;

        const box = selection.selection_box;
        const min_x = Math.min(box.start_x, box.current_x);
        const min_y = Math.min(box.start_y, box.current_y);
        const width = Math.abs(box.current_x - box.start_x);
        const height = Math.abs(box.current_y - box.start_y);

        // Don't render a box for microscopic clicks
        if (width < 5 && height < 5) return;

        this.ctx.fillStyle = "rgba(0, 255, 0, 0.2)";
        this.ctx.fillRect(min_x, min_y, width, height);

        this.ctx.strokeStyle = "rgba(0, 255, 0, 0.8)";
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(min_x, min_y, width, height);
    }
}
