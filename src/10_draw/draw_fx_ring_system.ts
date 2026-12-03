import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { clamp } from "../03_helpers/math/clamp";

function parse_hex_color(hex: string): { r: number; g: number; b: number } | null {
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

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

function lerp_hex(a: string, b: string, t: number): string {
    const ca = parse_hex_color(a);
    const cb = parse_hex_color(b);
    if (!ca || !cb) return t < 0.5 ? a : b;
    const r = Math.round(lerp(ca.r, cb.r, t));
    const g = Math.round(lerp(ca.g, cb.g, t));
    const bl = Math.round(lerp(ca.b, cb.b, t));
    return `rgb(${r},${g},${bl})`;
}

function sample_colors(colors: [string, string, string], t: number): string {
    if (t <= 0.5) return lerp_hex(colors[0], colors[1], t * 2);
    return lerp_hex(colors[1], colors[2], (t - 0.5) * 2);
}

function ease_out_cubic(t: number): number {
    const u = 1 - t;
    return 1 - u * u * u;
}

export class draw_fx_ring_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        for (const e of manager.query(["location", "fx_ring"])) {
            const loc = e.components.location!;
            const fx = e.components.fx_ring!;

            const age = tick - fx.created_at_tick;
            if (age < 0) continue;

            const t = clamp(age / fx.duration_ticks, 0, 1);
            if (t >= 1) continue;

            const grow = ease_out_cubic(t);
            const radius = lerp(fx.size_min, fx.size_max, grow);
            const color = sample_colors(fx.colors, t);
            const thickness = Math.max(0.25, lerp(fx.min_thickness, fx.max_thickness, grow));
            const transparency = clamp(lerp(fx.min_transparency, fx.max_transparency, t), 0, 1);
            const alpha = 1 - transparency;

            this.ctx.save();
            this.ctx.globalAlpha = alpha * 0.35;
            this.ctx.strokeStyle = color;
            this.ctx.lineWidth = thickness + Math.max(2, thickness * 0.75);
            this.ctx.beginPath();
            this.ctx.arc(loc.x.value, loc.y.value, radius, 0, Math.PI * 2);
            this.ctx.stroke();

            this.ctx.globalAlpha = alpha;
            this.ctx.lineWidth = thickness;
            this.ctx.beginPath();
            this.ctx.arc(loc.x.value, loc.y.value, radius, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.restore();
        }
    }
}
