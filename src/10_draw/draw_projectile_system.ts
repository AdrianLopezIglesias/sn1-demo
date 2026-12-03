import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class draw_projectile_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const projectiles = manager.query(["location", "action"]);

        for (const proj of projectiles) {
            const action = proj.components.action!;
            if (action.type !== "travel") continue;

            const loc = proj.components.location!;

            // Draw healing shots green, normal shots yellow
            this.ctx.fillStyle = action.damage < 0 ? "#00FF00" : "yellow";
            this.ctx.beginPath();
            this.ctx.arc(loc.x.value, loc.y.value, 1, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }
}
