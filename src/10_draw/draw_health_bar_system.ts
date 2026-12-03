import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { get_entity_center } from "../03_helpers/math/geometry";

export class draw_health_bar_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const units = manager.query(["location", "collision", "hp"]);

        for (const unit of units) {
            const col = unit.components.collision!;
            const hp = unit.components.hp!;
            const center = get_entity_center(unit);

            const hp_percentage = Math.max(0, hp.current / hp.max);

            const bar_width = col.shape === "circle" ? col.radius * 2 : col.width;
            const bar_height = 4;

            // Float the bar nicely above the true collision center
            const start_x = center.x - bar_width / 2;
            const start_y = center.y - (col.shape === "circle" ? col.radius : col.height / 2) - 8;

            this.ctx.fillStyle = "red";
            this.ctx.fillRect(start_x, start_y, bar_width, bar_height);

            this.ctx.fillStyle = "#00FF00";
            this.ctx.fillRect(start_x, start_y, bar_width * hp_percentage, bar_height);

            this.ctx.strokeStyle = "black";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(start_x, start_y, bar_width, bar_height);
        }
    }
}
