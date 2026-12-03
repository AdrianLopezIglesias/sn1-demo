import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rts2_resource_ids } from "../01_types/rts2/rts2_resource_id";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { get_entity_center } from "../03_helpers/math/geometry";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_missing, is_string } from "../03_helpers/sn1/is";
import { rts2_bag_held } from "../03_helpers/rts2/rts2_policy";
import { crafter_is_station } from "../03_helpers/rts2/rts2_crafter";
import { not } from "../03_helpers/sn1/not";
import { draw_inventory_boxes, inventory_box_slots } from "./draw_inventory_boxes";
import { sim_config } from "../../sim_config";
import { in_world_rect, visible_world_rect } from "./visible_world_rect";
import { draws_simplified } from "./draw_detail";

const bar_w = 40;
const bar_h = 4;
const box_w = 6;
const box_h = 8;
const box_gap = 2;
const crafter_top_offset = 32;
const stack_gap = 3;

function bag_fill_color(bag: { [key: string]: number }): string {
    let fill = "#d4783c";
    for (const resource_id of rts2_resource_ids) {
        const held = bag[resource_id] || 0;
        const bag_has_this = is(held, "larger_than", 0);
        if (bag_has_this) {
            const def = get_rts2_resource(resource_id);
            const color = get_property(def, "fill_color", fill);
            if (is_string(color)) {
                return color;
            }
            return fill;
        }
    }
    return fill;
}

export class draw_rts2_crafter_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const crafters = manager.query(["rts2_crafter", "mana", "location"]);
        const no_crafters = is(crafters.length, "equal_to", 0);
        if (no_crafters) {
            return;
        }
        const on_screen = visible_world_rect(this.ctx, 120);
        const simplified = draws_simplified(this.ctx);
        for (const ent of crafters) {
            const crafter = ent.components.rts2_crafter;
            if (is_missing(crafter)) {
                continue;
            }
            if (not(crafter_is_station(ent))) {
                continue;
            }
            const bag = ent.components.mana;
            if (is_missing(bag)) {
                continue;
            }
            const center = get_entity_center(ent);
            if (!in_world_rect(on_screen, center.x, center.y)) {
                continue;
            }
            let fill = 0;
            for (const thread of crafter.threads) {
                const thread_is_idle = is_missing(thread.skill_id);
                if (thread_is_idle) {
                    continue;
                }
                fill = thread.progress;
                break;
            }
            const fill_is_too_low = is(fill, "lower_than", 0);
            if (fill_is_too_low) {
                fill = 0;
            }
            const fill_is_too_high = is(fill, "larger_than", 1);
            if (fill_is_too_high) {
                fill = 1;
            }
            const held = rts2_bag_held(bag);
            const capacity = crafter.slot_cap;
            const fill_color = bag_fill_color(bag);
            const slots = inventory_box_slots(capacity);
            const cols = Math.min(sim_config.rts2.inventory.cols, slots);
            const rows = Math.ceil(slots / cols);
            const boxes_h = rows * box_h + (rows - 1) * box_gap;
            const circle_top = center.y - crafter_top_offset;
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
            if (simplified) {
                continue;
            }
            draw_inventory_boxes(this.ctx, {
                x: center.x,
                y: box_y,
                held,
                capacity,
                fill: fill_color,
                box_w,
                box_h,
                gap: box_gap,
                align: "center",
            });
        }
    }
}
