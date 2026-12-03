import type { representation_drawable_type } from "../01_types/components/representation_component";
import { get_asset_image } from "../12_assets/asset_registry";
import { get_sprite_frame_rect, get_sprite_sheet } from "../12_assets/sprite_catalog";

function parse_hex(hex: string): { r: number; g: number; b: number } | null {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length === 3) {
        const r = parseInt(raw[0] + raw[0], 16);
        const g = parseInt(raw[1] + raw[1], 16);
        const b = parseInt(raw[2] + raw[2], 16);
        if ([r, g, b].some((n) => Number.isNaN(n))) return null;
        return { r, g, b };
    }
    if (raw.length === 6) {
        const r = parseInt(raw.slice(0, 2), 16);
        const g = parseInt(raw.slice(2, 4), 16);
        const b = parseInt(raw.slice(4, 6), 16);
        if ([r, g, b].some((n) => Number.isNaN(n))) return null;
        return { r, g, b };
    }
    return null;
}

function clamp_byte(n: number): number {
    return Math.max(0, Math.min(255, Math.round(n)));
}

function darken_hex(hex: string, amount: number): string {
    const c = parse_hex(hex);
    if (!c) return hex;
    return `rgb(${clamp_byte(c.r * (1 - amount))},${clamp_byte(c.g * (1 - amount))},${clamp_byte(c.b * (1 - amount))})`;
}

function draw_placeholder(ctx: CanvasRenderingContext2D, left: number, top: number, w: number, h: number) {
    ctx.fillStyle = "rgba(80,80,90,0.85)";
    ctx.fillRect(left, top, w, h);
    ctx.strokeStyle = "rgba(200,200,220,0.6)";
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, w, h);
}

type board_game_disc_drawable_type = Extract<representation_drawable_type, { kind: "boardGameDisc" }>;

function path_board_token(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    shape: "circle" | "square" | "diamond" | "triangle",
): void {
    ctx.beginPath();
    if (shape === "circle") {
        ctx.arc(x, y, r, 0, Math.PI * 2);
        return;
    }
    if (shape === "square") {
        const s = r * 0.92;
        ctx.rect(x - s, y - s, s * 2, s * 2);
        return;
    }
    if (shape === "diamond") {
        ctx.moveTo(x, y - r);
        ctx.lineTo(x + r, y);
        ctx.lineTo(x, y + r);
        ctx.lineTo(x - r, y);
        ctx.closePath();
        return;
    }
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.9, y + r * 0.75);
    ctx.lineTo(x - r * 0.9, y + r * 0.75);
    ctx.closePath();
}

function draw_board_game_chip(ctx: CanvasRenderingContext2D, x: number, y: number, d: board_game_disc_drawable_type): void {
    const r = Math.max(1, d.size ?? d.radius ?? 12);
    const content_scale = Math.max(0.05, d.content_scale ?? 1);
    const shape = d.shape ?? "circle";
    const fill = d.fill_color ?? d.color ?? "#888888";
    const border = d.border_color ?? darken_hex(fill, 0.35);
    const font_color = d.font_color ?? "#ffffff";
    const line_w = Math.max(1.5, r * 0.1);

    if (d.highlight) {
        const ring = parse_hex(d.border_color ?? fill) ?? { r: 26, g: 140, b: 255 };
        for (const [rr, alpha] of [
            [r * 1.85, 0.1],
            [r * 1.55, 0.18],
            [r * 1.28, 0.28],
        ] as const) {
            path_board_token(ctx, x, y, rr, shape);
            ctx.fillStyle = `rgba(${ring.r},${ring.g},${ring.b},${alpha})`;
            ctx.fill();
        }
        path_board_token(ctx, x, y, r * 1.16, shape);
        ctx.strokeStyle = `rgba(${Math.min(255, ring.r + 70)},${Math.min(255, ring.g + 70)},${Math.min(255, ring.b + 70)},0.95)`;
        ctx.lineWidth = Math.max(2.5, r * 0.16);
        ctx.stroke();
    }

    path_board_token(ctx, x, y, r, shape);
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.save();
    path_board_token(ctx, x, y, r, shape);
    ctx.clip();
    const gloss = ctx.createRadialGradient(x - r * 0.28, y - r * 0.32, r * 0.05, x, y, r * 1.05);
    gloss.addColorStop(0, "rgba(255,255,255,0.22)");
    gloss.addColorStop(0.35, "rgba(255,255,255,0.08)");
    gloss.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = gloss;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();

    ctx.strokeStyle = border;
    ctx.lineWidth = line_w;
    ctx.lineJoin = "round";
    path_board_token(ctx, x, y, r, shape);
    ctx.stroke();

    const content_r = r * 0.72 * content_scale;
    const icon_id = d.icon_asset_id;
    const img = icon_id ? get_asset_image(icon_id) : null;
    if (img && icon_id) {
        const art = content_r * 1.35;
        ctx.save();
        path_board_token(ctx, x, y, Math.min(r * 0.96, content_r * 1.15), shape);
        ctx.clip();
        ctx.drawImage(img, x - art / 2, y - art / 2 - art * 0.08, art, art);
        ctx.restore();
        return;
    }

    const raw = (d.label ?? "").trim().slice(0, 2);
    if (raw.length === 0) return;
    const font_px = Math.max(8, Math.round(content_r * 1.15));
    ctx.fillStyle = font_color;
    ctx.font = `bold ${font_px}px Arial`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(raw, x, y + r * (shape === "triangle" ? 0.18 : 0.03));
}

type resource_chip_drawable_type = Extract<representation_drawable_type, { kind: "resource_chip" }>;

function draw_resource_chip(ctx: CanvasRenderingContext2D, x: number, y: number, d: resource_chip_drawable_type): void {
    const w = Math.max(8, d.width);
    const h = Math.max(8, d.height);
    const left = x - w / 2;
    const top = y - h / 2;
    const fill = d.fill_color ?? "#241e18";
    const border = d.border_color ?? "#1a1410";
    const font_color = d.font_color ?? "#f4efe2";
    const pad = Math.max(2, Math.round(h * 0.12));

    ctx.fillStyle = fill;
    ctx.fillRect(left, top, w, h);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left, top, w, h);

    const img = d.icon_asset_id ? get_asset_image(d.icon_asset_id) : null;
    const icon = h - pad * 2;
    let text_x = left + pad;
    if (img) {
        ctx.drawImage(img, left + pad, top + pad, icon, icon);
        text_x = left + pad + icon + pad;
    }

    const raw = (d.label ?? "").trim();
    if (raw.length === 0) return;
    const font_px = Math.max(8, Math.round(h * 0.62));
    ctx.fillStyle = font_color;
    ctx.font = `bold ${font_px}px Arial`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 3;
    ctx.strokeText(raw, text_x, y + 0.5);
    ctx.fillText(raw, text_x, y + 0.5);
}

export function draw_representation_drawable(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    drawable: representation_drawable_type,
): void {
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

    if (drawable.kind === "boardGameDisc") {
        draw_board_game_chip(ctx, x, y, drawable);
        return;
    }

    if (drawable.kind === "resource_chip") {
        draw_resource_chip(ctx, x, y, drawable);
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
