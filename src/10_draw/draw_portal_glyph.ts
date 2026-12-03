import type { board_game_portal_color_type } from "../01_types/boardgame/board_game_types";
import { board_game_portal_hex } from "../03_helpers/boardgame/portal_colors";
import type { chamber_rect_type } from "../01_types/components/board_game_section_component";

type rgb_type = { r: number; g: number; b: number };

function parse_hex(hex: string): rgb_type {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    return {
        r: parseInt(raw.slice(0, 2), 16) || 0,
        g: parseInt(raw.slice(2, 4), 16) || 0,
        b: parseInt(raw.slice(4, 6), 16) || 0,
    };
}

function rgba(c: rgb_type, a: number): string {
    return `rgba(${c.r},${c.g},${c.b},${a})`;
}

function mix(a: rgb_type, b: rgb_type, t: number): rgb_type {
    return {
        r: Math.round(a.r + (b.r - a.r) * t),
        g: Math.round(a.g + (b.g - a.g) * t),
        b: Math.round(a.b + (b.b - a.b) * t),
    };
}

function darken(c: rgb_type, amount: number): rgb_type {
    return mix(c, { r: 0, g: 0, b: 0 }, amount);
}

export function portal_anchor(rects: chamber_rect_type[]): { x: number; y: number } {
    const r = rects[0];
    return {
        x: r.x + Math.min(22, r.w * 0.28),
        y: r.y + Math.min(22, r.h * 0.28),
    };
}

function draw_portal_water(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, hex: string, tick: number): void {
    const pigment = parse_hex(hex);
    const white: rgb_type = { r: 255, g: 255, b: 255 };
    const deep = darken(pigment, 0.42);
    const t = tick * 0.035;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = rgba(deep, 0.96);
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);

    const gx = x + Math.cos(t * 0.7) * radius * 0.18;
    const gy = y + Math.sin(t * 0.55) * radius * 0.16;
    const body = ctx.createRadialGradient(gx, gy, 0, x, y, radius);
    body.addColorStop(0, rgba(white, 0.82));
    body.addColorStop(0.28, rgba(mix(white, pigment, 0.35), 0.7));
    body.addColorStop(0.62, rgba(pigment, 0.78));
    body.addColorStop(1, rgba(deep, 0.98));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = rgba(white, 0.55);
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
        const u = (t * 0.55 + i / 4) % 1;
        ctx.globalAlpha = 0.5 * (1 - u);
        ctx.lineWidth = 1.15;
        ctx.beginPath();
        ctx.arc(x, y, 1.2 + u * (radius - 1.4), 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = rgba(mix(white, pigment, 0.2), 1);
    ctx.lineWidth = 1;
    for (let band = 0; band < 3; band++) {
        const phase = t + band * 1.8;
        ctx.beginPath();
        const steps = 18;
        for (let i = 0; i <= steps; i++) {
            const a = (i / steps) * Math.PI * 2;
            const wobble = Math.sin(a * 3 + phase) * radius * 0.16;
            const rr = radius * (0.28 + band * 0.2) + wobble;
            const px = x + Math.cos(a + phase * 0.12) * rr;
            const py = y + Math.sin(a + phase * 0.12) * rr;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
    }

    ctx.globalAlpha = 0.55;
    ctx.fillStyle = rgba(white, 0.5);
    ctx.beginPath();
    ctx.ellipse(x - radius * 0.28, y - radius * 0.32, radius * 0.28, radius * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export function draw_portal_art(
    ctx: CanvasRenderingContext2D,
    color: board_game_portal_color_type,
    x: number,
    y: number,
    w: number,
    h: number,
    tick = 0,
): void {
    const hex = board_game_portal_hex[color];
    const cx = x + w / 2;
    const cy = y + h / 2;
    const radius = Math.max(w, h) * 0.62;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    draw_portal_water(ctx, cx, cy, radius, hex, tick);
    ctx.restore();
}

export function draw_portal_glyph(
    ctx: CanvasRenderingContext2D,
    rects: chamber_rect_type[],
    color: board_game_portal_color_type,
    tick: number,
): void {
    const p = portal_anchor(rects);
    const hex = board_game_portal_hex[color];
    ctx.save();
    draw_portal_water(ctx, p.x, p.y, 8.2, hex, tick);
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hex;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
}
