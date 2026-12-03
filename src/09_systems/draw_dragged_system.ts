import { type system_type } from "../02_engine/tick_engine";
import { entity_manager_definition } from "../02_engine/entity_manager";

export class draw_dragged_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const cards = manager.query(["location", "size", "draggable"]);

        for (const card of cards) {
            const loc = card.components.location!;
            const size = card.components.size!;
            const drag = card.components.draggable!;

            if (drag.is_dragged) {
                this.ctx.strokeStyle = "green";
                this.ctx.lineWidth = 3;
                this.ctx.strokeRect(loc.x.value, loc.y.value, size.width, size.height);
            }
        }
    }
}
