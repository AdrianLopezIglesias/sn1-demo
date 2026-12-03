import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_view } from "../04_builders/with_view";
import { sim_config } from "../../sim_config";
import { focus_camera_on_world_point } from "../03_helpers/boardgame/board_camera";

export function spawn_telenovela001(manager: entity_manager_definition, canvas_w: number, canvas_h: number): void {
    pipe(
        manager.spawn(),
        with_view({
            name: "main",
            x: 0,
            y: 0,
            width: canvas_w,
            height: canvas_h,
            displaying: true,
            active: true,
            zIndex: 0,
            draw_chrome: false,
        }),
    );

    const cfg = sim_config.telenovela001;
    focus_camera_on_world_point(manager, cfg.board_width / 2, cfg.board_height / 2);
}
