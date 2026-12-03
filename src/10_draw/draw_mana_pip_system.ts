import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { board_game_mana_color_type } from "../01_types/boardgame/board_game_combat_types";
import { board_game_mana_colors, board_game_mana_hex } from "../03_helpers/boardgame/mana_colors";
import { flatten_spent_mana } from "../03_helpers/boardgame/mana_cost";
import { rts2_bag_held } from "../03_helpers/rts2/rts2_policy";
import { crafter_is_station } from "../03_helpers/rts2/rts2_crafter";
import { get_entity_center } from "../03_helpers/math/geometry";
import { draw_inventory_boxes } from "./draw_inventory_boxes";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { sim_config } from "../../sim_config";
import { in_world_rect, visible_world_rect } from "./visible_world_rect";
import { draws_simplified } from "./draw_detail";

function path_diamond(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
}

function dominant_color(bag: Record<board_game_mana_color_type, number>): board_game_mana_color_type | null {
    let best: board_game_mana_color_type | null = null;
    let n = 0;
    for (const color of board_game_mana_colors) {
        if (bag[color] > n) {
            n = bag[color];
            best = color;
        }
    }
    return best;
}

function bag_fill(bag: { [key: string]: number }): string {
    for (const id of sim_config.rts2.inventory.boxes) {
        if ((bag[id] ?? 0) <= 0) continue;
        return get_rts2_resource(id)?.fill_color ?? "#c8b090";
    }
    const dom = dominant_color(bag as Record<board_game_mana_color_type, number>);
    return dom ? board_game_mana_hex[dom] : "#c8b090";
}

function draw_pip_row(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    colors: readonly board_game_mana_color_type[],
    size: number,
    gap: number,
    per_row: number,
): void {
    const step = size * 2 + gap;
    for (let i = 0; i < colors.length; i++) {
        const col = i % per_row;
        const row = Math.floor(i / per_row);
        const row_count = Math.min(per_row, colors.length - row * per_row);
        const row_w = row_count * step - gap;
        const x = cx - row_w / 2 + size + col * step;
        const y = cy + row * step;
        path_diamond(ctx, x, y, size);
        ctx.fillStyle = board_game_mana_hex[colors[i]];
        ctx.fill();
        ctx.strokeStyle = "#1a1410";
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

export class draw_mana_pip_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        // The simple map leaves every bag's little boxes out.
        if (draws_simplified(this.ctx)) return;
        const rts2 = manager.query(["rts2_dock"]).length > 0;
        const holders = manager.query(["mana", "location"]);
        // Bags off screen are skipped; the margin keeps a bag half on screen drawn.
        const on_screen = visible_world_rect(this.ctx, 60);
        for (const ent of holders) {
            const bag = ent.components.mana!;
            const center = get_entity_center(ent);
            if (!in_world_rect(on_screen, center.x, center.y)) continue;
            const is_base = !!ent.components.controllable;

            if (rts2) {
                if (crafter_is_station(ent)) continue;
                const held = rts2_bag_held(bag);
                const col = ent.components.collision;
                const below = is_base ? 18 : col?.shape === "circle" ? col.radius + 6 : col?.shape === "rectangle" ? col.height / 2 + 6 : 8;
                draw_inventory_boxes(this.ctx, {
                    x: center.x,
                    y: center.y + below,
                    held,
                    capacity: bag.maximum,
                    fill: bag_fill(bag),
                    box_w: 6,
                    box_h: 8,
                    gap: 2,
                    align: "center",
                });
                continue;
            }

            const colors = flatten_spent_mana(bag);
            if (colors.length === 0) continue;
            if (is_base) {
                draw_pip_row(this.ctx, center.x, center.y, colors, 6, 3, 5);
                continue;
            }
            const col = ent.components.collision;
            const below = col?.shape === "circle" ? col.radius + 8 : col?.shape === "rectangle" ? col.height / 2 + 8 : 8;
            draw_pip_row(this.ctx, center.x, center.y + below, colors, 4, 2, 4);
        }
    }
}
