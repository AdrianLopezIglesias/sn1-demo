import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { draw_fx_fire_at } from "./draw_fx_fire";

export class draw_fx_fire_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        for (const e of manager.query(["location", "fx_fire"])) {
            const fx = e.components.fx_fire!;
            if (fx.space === "screen") continue;
            const loc = e.components.location!;
            const age = tick - fx.created_at_tick;
            if (age < 0) continue;
            if (fx.duration_ticks > 0 && age >= fx.duration_ticks) continue;
            draw_fx_fire_at(this.ctx, loc.x.value, loc.y.value, fx, tick);
        }
    }
}
