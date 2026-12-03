import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { get_entity_center } from "../03_helpers/math/geometry";
import { draw_inventory_boxes, inventory_box_slots } from "./draw_inventory_boxes";
import { sim_config } from "../../sim_config";
import { in_world_rect, visible_world_rect } from "./visible_world_rect";
import { draws_simplified } from "./draw_detail";

const bar_w = 40;
const bar_h = 4;
const box_w = 6;
const box_h = 8;
const box_gap = 2;

export class draw_rts2_mana_generator_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const generators = manager.query(["rts2_mana_generator", "location"]);
        if (generators.length === 0) return;
        const on_screen = visible_world_rect(this.ctx, 120);
        const simplified = draws_simplified(this.ctx);

        for (const ent of generators) {
            const gen = ent.components.rts2_mana_generator!;
            const fill_color = get_rts2_resource(gen.resource_id)?.fill_color ?? "#c8b090";
            const center = get_entity_center(ent);
            if (!in_world_rect(on_screen, center.x, center.y)) continue;
            const full = gen.stored >= gen.max_storage;
            const fill = full ? 1 : Math.max(0, Math.min(1, gen.spawn_progress));
            const slots = inventory_box_slots(gen.max_storage);
            const cols = Math.min(sim_config.rts2.inventory.cols, slots);
            const rows = Math.ceil(slots / cols);
            const boxes_h = rows * box_h + (rows - 1) * box_gap;
            const circle_top = center.y - 32;
            const stack_gap = 3;
            const bar_x = center.x - bar_w / 2;
            const bar_y = circle_top - stack_gap - boxes_h - stack_gap - bar_h;
            const box_y = circle_top - stack_gap - boxes_h;

            this.ctx.fillStyle = "#1a1410";
            this.ctx.fillRect(bar_x, bar_y, bar_w, bar_h);
            this.ctx.fillStyle = fill_color;
            this.ctx.fillRect(bar_x, bar_y, bar_w * fill, bar_h);
            this.ctx.strokeStyle = "#1a1410";
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(bar_x, bar_y, bar_w, bar_h);
            if (simplified) continue;
            draw_inventory_boxes(this.ctx, {
                x: center.x,
                y: box_y,
                held: gen.stored,
                capacity: gen.max_storage,
                fill: fill_color,
                box_w,
                box_h,
                gap: box_gap,
                align: "center",
            });
        }
    }
}
