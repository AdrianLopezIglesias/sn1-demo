import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { with_dialog001_session } from "../04_builders/with_dialog001_session";
import { with_view } from "../04_builders/with_view";
import { create_dialog001_red_mana_session } from "../03_helpers/dialog001/dialog001_scenario";

export function spawn_dialog001(manager: entity_manager_definition, canvas_w: number, canvas_h: number): void {
    pipe(
        manager.spawn(),
        with_view({
            name: "map",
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
    pipe(manager.spawn(), with_dialog001_session(create_dialog001_red_mana_session()));
}
