// src/10_draw/draw_camera_setup_system_definition.ts
import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { apply_board_camera, get_board_view_well } from "../03_helpers/boardgame/board_camera";

export class draw_camera_setup_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const locals = manager.query(["camera"]);
        if (locals.length === 0) return;

        const cam = locals[0].components.camera!;
        const well = get_board_view_well(manager);
        if (well) {
            apply_board_camera(this.ctx, cam, well);
            return;
        }

        this.ctx.save();
        this.ctx.scale(cam.zoom, cam.zoom);
        this.ctx.translate(-cam.x, -cam.y);
    }
}
