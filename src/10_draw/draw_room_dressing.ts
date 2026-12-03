import type { room_dressing_type } from "../01_types/boardgame/room_theme_types";
import { get_room_theme } from "../07_data/room_theme_catalog";
import { make_processor_canvas } from "./processor_canvas";

const dressing_sheets = new WeakMap<room_dressing_type, HTMLCanvasElement>();

function paint_room_dressing(ctx: CanvasRenderingContext2D, dressing: room_dressing_type, origin_x: number, origin_y: number): void {
    const theme = get_room_theme(dressing.theme_id);
    const unit = dressing.unit_px;
    const thick = Math.max(2, Math.round(unit * 0.05));
    ctx.save();
    for (const tile of dressing.tiles) {
        const x = origin_x + tile.gx * unit;
        const y = origin_y + tile.gy * unit;
        const wall = tile.tag.wall;
        ctx.fillStyle = theme.palette.inner;
        ctx.fillRect(x, y, unit + 1, unit + 1);

        ctx.fillStyle = theme.palette.wall;
        if (wall.n) ctx.fillRect(x, y, unit + 1, thick);
        if (wall.s) ctx.fillRect(x, y + unit - thick, unit + 1, thick + 1);
        if (wall.w) ctx.fillRect(x, y, thick, unit + 1);
        if (wall.e) ctx.fillRect(x + unit - thick, y, thick + 1, unit + 1);
    }
    ctx.restore();
}

function dressing_sheet(dressing: room_dressing_type): HTMLCanvasElement | null {
    const hit = dressing_sheets.get(dressing);
    if (hit) return hit;
    const w = dressing.cols * dressing.unit_px + 1;
    const h = dressing.rows * dressing.unit_px + 1;
    if (w <= 0 || h <= 0) return null;
    const { canvas: sheet, ctx } = make_processor_canvas(w, h);
    if (!ctx) return null;
    paint_room_dressing(ctx, dressing, 0, 0);
    dressing_sheets.set(dressing, sheet);
    return sheet;
}

export function draw_room_dressing(ctx: CanvasRenderingContext2D, dressing: room_dressing_type): void {
    const sheet = dressing_sheet(dressing);
    if (sheet) {
        ctx.drawImage(sheet, dressing.origin_x, dressing.origin_y);
        return;
    }
    paint_room_dressing(ctx, dressing, dressing.origin_x, dressing.origin_y);
}
