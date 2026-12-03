import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { sim_config } from "../../sim_config";

export class draw_chunk_scores_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        if (!sim_config.debug_chunk_scores) return;

        const locals = manager.query(["player_selection"]);
        if (locals.length === 0) return;

        const selected_ids = locals[0].components.player_selection!.selected_entities;
        if (selected_ids.length === 0) return;

        const width = this.ctx.canvas.width;
        const height = this.ctx.canvas.height;

        this.ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();

        for (let x = 0; x <= width; x += sim_config.chunk_size) {
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, height);
        }
        for (let y = 0; y <= height; y += sim_config.chunk_size) {
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(width, y);
        }
        this.ctx.stroke();

        const units = manager.query(["memory", "chunk"]);

        this.ctx.font = "12px Arial";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";

        for (const id of selected_ids) {
            const unit = units.find((e) => e.id === id);
            if (!unit || !unit.components.memory?.last_evaluated_scores) continue;

            const scores = unit.components.memory.last_evaluated_scores;

            for (const [key, score] of scores.entries()) {
                const [cxStr, cyStr] = key.split(",");
                const cx = parseInt(cxStr);
                const cy = parseInt(cyStr);

                const px = cx * sim_config.chunk_size;
                const py = cy * sim_config.chunk_size;

                this.ctx.fillStyle = "rgba(0, 255, 255, 0.1)";
                this.ctx.fillRect(px, py, sim_config.chunk_size, sim_config.chunk_size);

                this.ctx.strokeStyle = "rgba(0, 255, 255, 0.5)";
                this.ctx.lineWidth = 2;
                this.ctx.strokeRect(px, py, sim_config.chunk_size, sim_config.chunk_size);

                this.ctx.fillStyle = "white";

                let display_score = Math.floor(score).toString();
                if (Math.abs(score) > 100000) {
                    display_score = (score / 1000).toFixed(1) + "k";
                }

                this.ctx.fillText(display_score, px + sim_config.chunk_size / 2, py + sim_config.chunk_size / 2);
            }
        }
    }
}
