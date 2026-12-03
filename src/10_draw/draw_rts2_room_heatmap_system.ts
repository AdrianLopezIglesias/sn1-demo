import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { visible_world_rect } from "./visible_world_rect";
import { world_room_knowers } from "../03_helpers/rts2/rts2_world_board";
import { global_heatmap_is_on } from "../03_helpers/rts2/rts2_dock_heatmap";

const unvisited_color = "#000000";
const green = { r: 40, g: 220, b: 80 };
const blue = { r: 12, g: 30, b: 110 };

// With the heatmap on and one worker selected, every room she never entered is painted black.
// Every room she did enter is painted green on a relative scale: her most visited room is full green,
// a room with half her most visited count is half green over black, and so on.
// Drawn in world space, right over the room floors.
export class draw_rts2_room_heatmap_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const dock = manager.query(["rts2_dock"])[0]?.components.rts2_dock;
        if (dock && global_heatmap_is_on(dock)) {
            this.draw_global(manager);
            return;
        }
        if (!dock?.room_heatmap || dock.main_view !== "map") return;
        const selected = manager.query(["player_selection"])[0]?.components.player_selection?.selected_entities ?? [];
        if (selected.length !== 1) return;
        const visits = manager.get(selected[0]!)?.components.rts2_stats?.room_visits;
        if (!visits) return;
        let most = 0;
        for (const count of Object.values(visits)) most = Math.max(most, count);
        const on_screen = visible_world_rect(this.ctx, 0);
        this.ctx.save();
        for (const ent of manager.query(["board_game_section"])) {
            const section = ent.components.board_game_section!;
            if (section.kind !== "chamber") continue;
            const count = visits[section.section_id] ?? 0;
            const share = most > 0 ? count / most : 0;
            for (const r of section.rects) {
                const seen = r.x + r.w >= on_screen.left && r.x <= on_screen.right && r.y + r.h >= on_screen.top && r.y <= on_screen.bottom;
                if (!seen) continue;
                this.ctx.fillStyle = unvisited_color;
                this.ctx.fillRect(r.x, r.y, r.w, r.h);
                if (count === 0) continue;
                this.ctx.fillStyle = `rgba(${green.r}, ${green.g}, ${green.b}, ${share.toFixed(3)})`;
                this.ctx.fillRect(r.x, r.y, r.w, r.h);
            }
        }
        this.ctx.restore();
    }

    // The global heatmap: every room no living worker knows is painted black.
    // Every room some living worker knows is painted from blue to green by how many of the living workers know it:
    // a room one worker knows is near blue, a room every worker knows is full green.
    private draw_global(manager: entity_manager_definition): void {
        const { knowers, sighted } = world_room_knowers(manager);
        if (sighted === 0) return;
        const on_screen = visible_world_rect(this.ctx, 0);
        this.ctx.save();
        for (const ent of manager.query(["board_game_section"])) {
            const section = ent.components.board_game_section!;
            if (section.kind !== "chamber") continue;
            const count = knowers[section.section_id] ?? 0;
            const share = count / sighted;
            const mix = (from: number, to: number) => Math.round(from + (to - from) * share);
            const color = count === 0 ? unvisited_color : `rgb(${mix(blue.r, green.r)}, ${mix(blue.g, green.g)}, ${mix(blue.b, green.b)})`;
            for (const r of section.rects) {
                const seen = r.x + r.w >= on_screen.left && r.x <= on_screen.right && r.y + r.h >= on_screen.top && r.y <= on_screen.bottom;
                if (!seen) continue;
                this.ctx.fillStyle = color;
                this.ctx.fillRect(r.x, r.y, r.w, r.h);
            }
        }
        this.ctx.restore();
    }
}
