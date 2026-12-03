import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { entity_type } from "../01_types/entity";
import type { representation_drawable_type } from "../01_types/components/representation_component";
import { get_asset_image } from "../12_assets/asset_registry";
import { get_sprite_frame_rect, get_sprite_sheet } from "../12_assets/sprite_catalog";
import { get_displaying_views_sorted, is_entity_view_displaying } from "../03_helpers/view/view_helpers";

function draw_placeholder(ctx: CanvasRenderingContext2D, left: number, top: number, w: number, h: number) {
    ctx.fillStyle = "rgba(80,80,90,0.85)";
    ctx.fillRect(left, top, w, h);
    ctx.strokeStyle = "rgba(200,200,220,0.6)";
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, w, h);
}

function draw_drawable(ctx: CanvasRenderingContext2D, x: number, y: number, drawable: representation_drawable_type) {
    if (drawable.kind === "rect") {
        const left = x - drawable.width / 2;
        const top = y - drawable.height / 2;
        ctx.fillStyle = drawable.color;
        ctx.fillRect(left, top, drawable.width, drawable.height);
        if (drawable.stroke_color) {
            ctx.strokeStyle = drawable.stroke_color;
            ctx.lineWidth = 2;
            ctx.strokeRect(left, top, drawable.width, drawable.height);
        }
        return;
    }

    if (drawable.kind === "circle") {
        ctx.beginPath();
        ctx.arc(x, y, drawable.radius, 0, Math.PI * 2);
        ctx.fillStyle = drawable.color;
        ctx.fill();
        if (drawable.stroke_color) {
            ctx.strokeStyle = drawable.stroke_color;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        return;
    }

    if (drawable.kind === "triangle") {
        const s = drawable.size;
        const pointing = drawable.pointing ?? "up";
        ctx.beginPath();
        if (pointing === "up") {
            ctx.moveTo(x, y - s);
            ctx.lineTo(x + s * 0.75, y + s * 0.6);
            ctx.lineTo(x - s * 0.75, y + s * 0.6);
        } else if (pointing === "down") {
            ctx.moveTo(x, y + s);
            ctx.lineTo(x + s * 0.75, y - s * 0.6);
            ctx.lineTo(x - s * 0.75, y - s * 0.6);
        } else if (pointing === "left") {
            ctx.moveTo(x - s, y);
            ctx.lineTo(x + s * 0.6, y - s * 0.75);
            ctx.lineTo(x + s * 0.6, y + s * 0.75);
        } else {
            ctx.moveTo(x + s, y);
            ctx.lineTo(x - s * 0.6, y - s * 0.75);
            ctx.lineTo(x - s * 0.6, y + s * 0.75);
        }
        ctx.closePath();
        ctx.fillStyle = drawable.color;
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.5)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        return;
    }

    if (drawable.kind === "sprite") {
        const img = get_asset_image(drawable.asset_id);
        const w = drawable.width;
        const h = drawable.height;
        const anchor = drawable.anchor ?? "center";
        const left = anchor === "center" ? x - w / 2 : x;
        const top = anchor === "center" ? y - h / 2 : y;

        if (!img) {
            draw_placeholder(ctx, left, top, w, h);
            return;
        }

        ctx.drawImage(img, left, top, w, h);
        return;
    }

    if (drawable.kind === "spriteSheet") {
        const sheet = get_sprite_sheet(drawable.sheet_id);
        const w = drawable.width;
        const h = drawable.height;
        const anchor = drawable.anchor ?? "center";
        const left = anchor === "center" ? x - w / 2 : x;
        const top = anchor === "center" ? y - h / 2 : y;

        if (!sheet) {
            draw_placeholder(ctx, left, top, w, h);
            return;
        }

        const img = get_asset_image(sheet.asset_id);
        if (!img) {
            draw_placeholder(ctx, left, top, w, h);
            return;
        }

        const src = get_sprite_frame_rect(sheet, drawable.frame_index);
        ctx.drawImage(img, src.sx, src.sy, src.sw, src.sh, left, top, w, h);
    }
}

function draw_entity_rep(ctx: CanvasRenderingContext2D, e: entity_type): void {
    const rep = e.components.representation!;
    ctx.save();
    ctx.globalAlpha = rep.alpha;
    draw_drawable(ctx, rep.x, rep.y, rep.drawable);
    ctx.restore();
}

export class draw_representation_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const reps = manager.query(["representation"]);
        const views = get_displaying_views_sorted(manager);

        if (views.length === 0) {
            for (const e of reps) {
                draw_entity_rep(this.ctx, e);
            }
            return;
        }

        // Unassigned reps draw with the lowest view (typically main), if displaying.
        const by_view = new Map<number, entity_type[]>();
        const unassigned: entity_type[] = [];

        for (const e of reps) {
            if (!is_entity_view_displaying(manager, e)) continue;
            const mid = e.components.view_membership?.view_id;
            if (mid === undefined) {
                unassigned.push(e);
                continue;
            }
            const list = by_view.get(mid) ?? [];
            list.push(e);
            by_view.set(mid, list);
        }

        for (const view_ent of views) {
            const v = view_ent.components.view!;
            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.rect(v.x, v.y, v.width, v.height);
            this.ctx.clip();

            if (view_ent.components.view!.name === "main") {
                for (const e of unassigned) {
                    draw_entity_rep(this.ctx, e);
                }
            }

            const members = by_view.get(view_ent.id) ?? [];
            for (const e of members) {
                draw_entity_rep(this.ctx, e);
            }

            this.ctx.restore();
        }
    }
}
