import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";

export class draw_pointer_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, rng: rng_definition, tick: number): void {
        const pointers = manager.query(["location", "pointer"]);
        const queues = manager.query(["command_queue"]);
        const queue = queues.length > 0 ? queues[0].components.command_queue! : null;

        for (const p of pointers) {
            const loc = p.components.location!;
            const ptr = p.components.pointer!;

            const age = tick - ptr.created_at_tick;
            const lifespan = 30; // 500ms at 60 ticks/sec

            if (age > lifespan) {
                if (queue && !queue.commands.some((c) => c.action === "destroy_entity" && c.payload?.id === p.id)) {
                    queue.commands.push({ action: "destroy_entity", payload: { id: p.id } });
                }
                continue;
            }

            const progress = age / lifespan;
            const radius = 10 + progress * 15;
            const alpha = 1 - progress;

            this.ctx.beginPath();
            this.ctx.arc(loc.x.value, loc.y.value, radius, 0, Math.PI * 2);
            this.ctx.strokeStyle = ptr.color;
            this.ctx.globalAlpha = alpha;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
            this.ctx.globalAlpha = 1.0;
        }
    }
}
