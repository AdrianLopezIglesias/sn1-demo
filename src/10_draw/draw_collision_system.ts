import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class draw_collision_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const units = manager.query(["location", "collision"]);

        for (const unit of units) {
            const loc = unit.components.location!;
            const col = unit.components.collision!;

            this.ctx.strokeStyle = "yellow";
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();

            if (col.shape === "circle") {
                const center_x = loc.x.value + col.radius;
                const center_y = loc.y.value + col.radius;
                this.ctx.arc(center_x, center_y, col.radius, 0, Math.PI * 2);
            } else {
                this.ctx.rect(loc.x.value, loc.y.value, col.width, col.height);
            }

            this.ctx.stroke();
        }
    }
}
