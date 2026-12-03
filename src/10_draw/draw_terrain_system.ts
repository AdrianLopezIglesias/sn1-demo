import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { sim_config } from "../../sim_config";
import { visible_world_rect, type world_rect_type } from "./visible_world_rect";

// Terrain this far past the screen edge still draws, so it never pops in while the camera moves.
const offscreen_margin = 200;

function overlaps_screen(rect: world_rect_type, x: number, y: number, w: number, h: number): boolean {
    return x + w >= rect.left && x <= rect.right && y + h >= rect.top && y <= rect.bottom;
}

export class draw_terrain_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const terrains = manager.query(["location", "terrain"]);
        const has_chamber_look = manager.query(["board_game_section"]).length > 0;
        const on_screen = visible_world_rect(this.ctx, offscreen_margin);

        for (const t of terrains) {
            const loc = t.components.location!;
            const terrain = t.components.terrain!;
            const size = t.components.size;
            const col = t.components.collision;
            if (has_chamber_look && terrain.is_walkable) continue;
            const w = size ? size.width : col?.shape === "circle" ? col.radius * 2 : col?.shape === "rectangle" ? col.width : 0;
            const h = size ? size.height : col?.shape === "circle" ? col.radius * 2 : col?.shape === "rectangle" ? col.height : 0;
            if (!overlaps_screen(on_screen, loc.x.value, loc.y.value, w, h)) continue;

            if (sim_config.attention.enabled) {
                // Stone floor vs deep rock walls
                this.ctx.fillStyle = terrain.is_walkable ? "rgba(58, 54, 48, 0.92)" : "rgba(22, 18, 16, 0.98)";
                this.ctx.strokeStyle = terrain.is_walkable ? "rgba(90, 82, 70, 0.22)" : "rgba(12, 10, 9, 0.9)";
            } else {
                this.ctx.fillStyle = terrain.is_walkable ? "rgba(139, 69, 19, 0.3)" : "#555555";
                this.ctx.strokeStyle = "#333333";
            }
            this.ctx.lineWidth = terrain.is_walkable ? 1 : 0;

            if (size) {
                this.ctx.fillRect(loc.x.value, loc.y.value, size.width, size.height);
                this.ctx.strokeRect(loc.x.value, loc.y.value, size.width, size.height);
            } else if (col) {
                if (col.shape === "circle") {
                    const center_x = loc.x.value + col.radius;
                    const center_y = loc.y.value + col.radius;
                    this.ctx.beginPath();
                    this.ctx.arc(center_x, center_y, col.radius, 0, Math.PI * 2);
                    this.ctx.fill();
                    this.ctx.stroke();
                } else if (col.shape === "rectangle") {
                    this.ctx.beginPath();
                    this.ctx.rect(loc.x.value, loc.y.value, col.width, col.height);
                    this.ctx.fill();
                    this.ctx.stroke();
                }
            }
        }
    }
}
