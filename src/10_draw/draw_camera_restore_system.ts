// src/10_draw/draw_camera_restore_system_definition.ts
import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class draw_camera_restore_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const locals = manager.query(["camera"]);
        if (locals.length === 0) return;

        this.ctx.restore();
    }
}
