import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { draw_representation_drawable } from "./draw_representation_drawable";
import { explore_reveal_by_section } from "../03_helpers/boardgame/explore_reveal";
import { in_world_rect, visible_world_rect } from "./visible_world_rect";

// Anything this far past the screen edge still draws, so big pieces never pop in.
const offscreen_margin = 200;

/**
 * Draws representations with space === "world" under the camera transform
 * (same coordinate space as units and canvas FX).
 */
export class draw_world_representation_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const reveal_by_id = explore_reveal_by_section(manager);
        const on_screen = visible_world_rect(this.ctx, offscreen_margin);
        for (const e of manager.query(["representation"])) {
            const rep = e.components.representation!;
            if (rep.space !== "world") continue;
            if (!in_world_rect(on_screen, rep.x, rep.y)) continue;
            if (e.components.explore_item?.stowed) continue;
            const piece_section = e.components.board_game_piece?.section_id;
            const feature_section = e.components.explore_feature?.section_id;
            if (e.components.explore_item && piece_section && reveal_by_id.get(piece_section) !== "visible") {
                continue;
            }
            if (feature_section && reveal_by_id.get(feature_section) !== "visible") {
                continue;
            }

            this.ctx.save();
            this.ctx.globalAlpha = rep.alpha;
            draw_representation_drawable(this.ctx, rep.x, rep.y, rep.drawable);
            this.ctx.restore();
        }
    }
}
