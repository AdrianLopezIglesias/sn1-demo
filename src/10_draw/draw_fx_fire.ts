import type { fx_fire_component_type } from "../01_types/components/fx_fire_component";
import { rgb_css, sample_fire_rgb } from "../03_helpers/fx/fire_color";
import { fire_variant_profile } from "../03_helpers/fx/fire_variants";
import { hash01 } from "../03_helpers/fx/step_fire";

function draw_glow(ctx: CanvasRenderingContext2D, x: number, y: number, fx: fx_fire_component_type, tick: number): void {
    const profile = fire_variant_profile(fx.variant);
    const flicker = 0.82 + 0.18 * hash01(fx.seed, 3, Math.floor(tick / 2));
    const wide = profile.id === "mana_wisp";
    const radius = fx.size * profile.width * (wide ? 2.8 : 1.55) * profile.glow * flicker;
    const ry = radius * (wide ? 0.95 : 0.55);
    const mid = sample_fire_rgb(fx.colors, 0.45);
    const grd = ctx.createRadialGradient(x, y, 0, x, y, Math.max(8, radius));
    grd.addColorStop(0, rgb_css(mid, 0.42 * fx.intensity * flicker));
    grd.addColorStop(0.45, rgb_css(mid, 0.16 * fx.intensity));
    grd.addColorStop(1, rgb_css(mid, 0));
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.ellipse(x, y + fx.size * 0.04, radius, ry, 0, 0, Math.PI * 2);
    ctx.fill();
}

function draw_body(ctx: CanvasRenderingContext2D, x: number, y: number, fx: fx_fire_component_type, tick: number): void {
    const body = fx.body ?? 1;
    if (body <= 0.02) return;
    const profile = fire_variant_profile(fx.variant);
    const flicker = 0.88 + 0.12 * hash01(fx.seed, 7, Math.floor(tick / 2));
    const sway = Math.sin(tick * 0.09 + fx.seed) * profile.sway * fx.size * 0.04;
    const h = fx.size * profile.height * flicker;
    const w = fx.size * profile.width * (0.75 + 0.2 * hash01(fx.seed, 11, tick));
    const layers = 4;
    for (let i = 0; i < layers; i++) {
        const t = i / (layers - 1);
        const heat = 1 - t * 0.75;
        const rgb = sample_fire_rgb(fx.colors, heat);
        const ly = y - h * t * 0.72;
        const lw = w * (1 - t * 0.62);
        const lh = h * (0.34 - t * 0.08);
        const lx = x + sway * t;
        ctx.fillStyle = rgb_css(rgb, (0.55 - t * 0.18) * Math.min(1.2, fx.intensity) * body);
        ctx.beginPath();
        ctx.ellipse(lx, ly, Math.max(1.2, lw), Math.max(1.2, lh), 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

function draw_particles(ctx: CanvasRenderingContext2D, x: number, y: number, fx: fx_fire_component_type): void {
    for (const p of fx.particles) {
        const age = 1 - p.life / p.max_life;
        let alpha = p.kind === "smoke" ? 0.16 * (1 - age) : 0.7 * (1 - age * age);
        alpha *= Math.min(1.15, 0.45 + fx.intensity * 0.7);
        if (alpha <= 0.02) continue;
        const rgb = sample_fire_rgb(fx.colors, p.kind === "smoke" ? 0.08 : p.heat);
        const px = x + p.x;
        const py = y + p.y;
        const rx = Math.max(0.6, p.size * (p.kind === "flame" ? 0.55 : 0.7));
        const ry = Math.max(0.6, p.size * (p.kind === "flame" ? p.stretch * 0.45 : 0.7));
        ctx.fillStyle = rgb_css(rgb, alpha);
        ctx.beginPath();
        ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}

export function draw_fx_fire_at(ctx: CanvasRenderingContext2D, x: number, y: number, fx: fx_fire_component_type, tick: number): void {
    ctx.save();
    draw_glow(ctx, x, y, fx, tick);
    ctx.globalCompositeOperation = "lighter";
    draw_body(ctx, x, y, fx, tick);
    draw_particles(ctx, x, y, fx);
    ctx.restore();

    if (fx.label) {
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = "#d8d8d8";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "top";
        ctx.fillText(fx.label, x, y + 10);
        ctx.restore();
    }
}
