import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { rts2_craft_tier } from "../07_data/skills/skill_catalog";
import { get_asset_image } from "../12_assets/asset_registry";
import { list_filter_label, tier_filter_label, tier_filter_options, type list_filter_type } from "../03_helpers/rts2/rts2_world_board";
import type { dock_rect_type } from "../03_helpers/rts2/rts2_dock_layout";
import {
    rts2_panel_heading_h,
    type rts2_pager_type,
    rts2_tier_option_rects,
    rts2_tier_select_rect,
    rts2_resource_list_cell,
    rts2_resource_list_columns,
    type rts2_resource_list_layout_type,
} from "../03_helpers/rts2/rts2_dock_layout";

// The resource list: one row per resource, its icon, then a few numbers in fixed columns.
// Her wishlist and the Global panel both draw with it, so they look the same.

export type resource_list_row_type = {
    resource_id: rts2_resource_id_type;
    // One text per column after the icon.
    cells: readonly string[];
    color: string;
    // She is walking to pick it up: the icon gets a gold frame and an arrow.
    picking?: boolean;
    // Picked on the panel: the whole row is highlighted.
    picked?: boolean;
};

// A resource's square: its colour and icon. A gold frame and an arrow on its left while she is picking it up.
export function draw_resource_icon(ctx: CanvasRenderingContext2D, resource_id: rts2_resource_id_type, x: number, mid_y: number, cell: number, picking: boolean): void {
    const def = get_rts2_resource(resource_id);
    const y = mid_y - cell / 2;
    ctx.fillStyle = def?.fill_color ?? "#c8b090";
    ctx.fillRect(x, y, cell, cell);
    const img = def?.icon ? get_asset_image(def.icon) : undefined;
    if (img) {
        ctx.drawImage(img, x + 1, y + 1, cell - 2, cell - 2);
    }
    ctx.strokeStyle = picking ? "#ffd27a" : "#4a4034";
    ctx.lineWidth = picking ? 2 : 1;
    ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    if (picking) {
        ctx.fillStyle = "#ffd27a";
        ctx.beginPath();
        ctx.moveTo(x - 8, mid_y - 4);
        ctx.lineTo(x - 2, mid_y);
        ctx.lineTo(x - 8, mid_y + 4);
        ctx.closePath();
        ctx.fill();
    }
}

// Draws the title, the column headers and one row per resource at the layout's rows.
// Rows past the layout's last row are left out. Returns where the next section can start.
export function draw_resource_list(
    ctx: CanvasRenderingContext2D,
    layout: rts2_resource_list_layout_type,
    x: number,
    title: string,
    headers: readonly string[],
    rows: readonly resource_list_row_type[],
    columns: readonly number[] = rts2_resource_list_columns,
): number {
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f0e6d4";
    ctx.font = "700 11px sans-serif";
    ctx.fillText(title, x, layout.title_y);
    ctx.fillStyle = "#6a5a48";
    ctx.font = "9px sans-serif";
    // Every list gets a tier column right after the icon: the good's craft tier (1 is basic).
    const all_headers = [headers[0] ?? "", "tier", ...headers.slice(1)];
    all_headers.forEach((header, index) => ctx.fillText(header, x + (columns[index] ?? 0), layout.header_y));
    layout.rows.forEach((rect, index) => {
        const row = rows[index];
        if (row === undefined) return;
        const mid_y = rect.y + rect.h / 2;
        if (row.picked) {
            ctx.fillStyle = "rgba(74, 62, 44, 0.9)";
            ctx.fillRect(rect.x, rect.y + 1, rect.w, rect.h - 2);
            ctx.strokeStyle = "#e6c21a";
            ctx.lineWidth = 1;
            ctx.strokeRect(rect.x + 0.5, rect.y + 1.5, rect.w - 1, rect.h - 3);
        }
        draw_resource_icon(ctx, row.resource_id, x + 10, mid_y, rts2_resource_list_cell, row.picking === true);
        ctx.font = "10px sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = row.color;
        const cells = [String(rts2_craft_tier(row.resource_id)), ...row.cells];
        cells.forEach((cell, index) => ctx.fillText(cell, x + (columns[index + 1] ?? 0), mid_y));
    });
    return layout.bottom;
}

// A side panel's section title with a rule under it. Returns where the section's content starts.
export function draw_panel_heading(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, w: number): number {
    ctx.fillStyle = "#c8b090";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x, y + 8);
    ctx.strokeStyle = "#4a4034";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y + 18.5);
    ctx.lineTo(x + w, y + 18.5);
    ctx.stroke();
    return y + rts2_panel_heading_h;
}

// The filter dropdown over the resource list: the picked tier or item, and the tier choices below it while it is open.
// Drawn after the list, so the open choices sit on top of the rows.
export function draw_tier_select(ctx: CanvasRenderingContext2D, dock: dock_rect_type, filter: list_filter_type, open: boolean): void {
    const picked = filter.item === null ? filter.tier : undefined;
    const r = rts2_tier_select_rect(dock);
    ctx.fillStyle = "#241e18";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = "#6a5a48";
    ctx.lineWidth = 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.font = "10px sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = "#e8dcc8";
    ctx.fillText(list_filter_label(filter), r.x + 6, r.y + r.h / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#8a7a68";
    ctx.fillText("▾", r.x + r.w - 6, r.y + r.h / 2);
    if (!open) return;
    const options = rts2_tier_option_rects(dock, tier_filter_options.length);
    const first = options[0]!;
    const last = options[options.length - 1]!;
    ctx.fillStyle = "#1a1612";
    ctx.fillRect(first.x, first.y - 2, first.w, last.y + last.h - first.y + 4);
    ctx.strokeStyle = "#c8b090";
    ctx.strokeRect(first.x + 0.5, first.y - 1.5, first.w - 1, last.y + last.h - first.y + 3);
    tier_filter_options.forEach((tier, index) => {
        const o = options[index]!;
        if (tier === picked) {
            ctx.fillStyle = "#3a3228";
            ctx.fillRect(o.x + 1, o.y, o.w - 2, o.h);
        }
        ctx.textAlign = "left";
        ctx.fillStyle = "#f0e6d4";
        ctx.fillText(tier_filter_label(tier), o.x + 8, o.y + o.h / 2);
    });
}

// A pager: ‹ 2/3 ›. A button is dim when there is no page that way. Nothing is drawn for a single page.
export function draw_pager(ctx: CanvasRenderingContext2D, pager: rts2_pager_type): void {
    if (pager.pages <= 1) return;
    const button = (rect: dock_rect_type, label: string, on: boolean): void => {
        ctx.fillStyle = on ? "#3a3228" : "#1c1814";
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
        ctx.strokeStyle = on ? "#c8b090" : "#4a4034";
        ctx.lineWidth = 1;
        ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
        ctx.fillStyle = on ? "#f0e6d4" : "#6a5a48";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
    };
    button(pager.prev, "‹", pager.page > 0);
    button(pager.next, "›", pager.page < pager.pages - 1);
    ctx.fillStyle = "#c8b090";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${pager.page + 1}/${pager.pages}`, pager.label.x, pager.label.y);
}
