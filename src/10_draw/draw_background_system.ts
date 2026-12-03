import { type system_type } from "../02_engine/tick_engine";
import { entity_manager_definition } from "../02_engine/entity_manager";
import { rng_definition } from "../02_engine/rng";

export class draw_background_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, rng: rng_definition): void {
        this.ctx.fillStyle = "black";
        this.ctx.fillRect(0, 0, this.ctx.canvas.width, this.ctx.canvas.height);
    }
}
