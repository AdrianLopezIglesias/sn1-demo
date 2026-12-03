import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { visible_world_rect } from "./visible_world_rect";
import { global_heatmap_is_on } from "../03_helpers/rts2/rts2_dock_heatmap";
import { draw_resource_icon } from "./draw_resource_list";
import { can_afford_room, explore_cost_for, frontier_room_ids, has_sight, knows_room, queued_room } from "../03_helpers/rts2/rts2_sight";

const fog_color = "rgba(6, 6, 10, 0.82)";
const queued_color = "#e0b050";
const unaffordable_color = "#e07a6a";

// With one worker picked (and the heatmap off), every room she does not know is covered in fog,
// the room she is on her way to explore gets an amber outline, and each room she could explore next shows its price. Drawn in world space, over the room floors.
export class draw_rts2_sight_fog_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const dock = manager.query(["rts2_dock"])[0]?.components.rts2_dock;
        if (!dock || dock.room_heatmap || dock.main_view !== "map" || global_heatmap_is_on(dock)) return;
        const selected = manager.query(["player_selection"])[0]?.components.player_selection?.selected_entities ?? [];
        if (selected.length !== 1) return;
        const unit = manager.get(selected[0]!);
        if (unit === undefined || !has_sight(unit)) return;
        const queued = queued_room(manager, unit);
        const frontier = new Set(frontier_room_ids(manager, unit));
        const on_screen = visible_world_rect(this.ctx, 0);
        this.ctx.save();
        for (const ent of manager.query(["board_game_section"])) {
            const section = ent.components.board_game_section!;
            if (section.kind !== "chamber") continue;
            const known = knows_room(unit, section.section_id);
            const is_queued = section.section_id === queued;
            if (known && !is_queued) continue;
            for (const r of section.rects) {
                const seen = r.x + r.w >= on_screen.left && r.x <= on_screen.right && r.y + r.h >= on_screen.top && r.y <= on_screen.bottom;
                if (!seen) continue;
                if (!known) {
                    this.ctx.fillStyle = fog_color;
                    this.ctx.fillRect(r.x, r.y, r.w, r.h);
                }
                if (is_queued) {
                    this.ctx.strokeStyle = queued_color;
                    this.ctx.lineWidth = 6;
                    this.ctx.setLineDash([24, 16]);
                    this.ctx.strokeRect(r.x + 3, r.y + 3, r.w - 6, r.h - 6);
                    this.ctx.setLineDash([]);
                }
            }
            // A room she could explore next shows its price: the resource's icon and how many,
            // the number amber when she can pay it, red when she cannot yet.
            if (frontier.has(section.section_id)) {
                const cost = explore_cost_for(manager, unit, section.section_id);
                const affordable = can_afford_room(manager, unit, section.section_id);
                const icon_size = 90;
                const icon_x = section.center.x - icon_size - 6;
                draw_resource_icon(this.ctx, cost.resource_id, icon_x, section.center.y, icon_size, false);
                this.ctx.font = "700 80px sans-serif";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "middle";
                this.ctx.fillStyle = affordable ? queued_color : unaffordable_color;
                this.ctx.fillText(String(cost.amount), section.center.x + 6, section.center.y);
            }
        }
        this.ctx.restore();
    }
}
