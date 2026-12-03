import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { clamp } from "../03_helpers/math/clamp";

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

/** Deterministic 0..1 noise from integer keys (stable bolt shape + light flicker). */
function hash01(seed: number, i: number, frame: number): number {
    let n = (seed ^ (i * 374761393) ^ (frame * 668265263)) >>> 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function build_bolt_path(
    start_x: number,
    start_y: number,
    end_x: number,
    end_y: number,
    segment_count: number,
    jitter: number,
    seed: number,
    tick: number,
): { x: number; y: number }[] {
    const points: { x: number; y: number }[] = [];
    const dx = end_x - start_x;
    const dy = end_y - start_y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const flicker_frame = Math.floor(tick / 2);

    const segs = Math.max(2, segment_count);
    for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        let x = lerp(start_x, end_x, t);
        let y = lerp(start_y, end_y, t);

        if (i > 0 && i < segs) {
            const envelope = Math.sin(Math.PI * t);
            const offset = (hash01(seed, i, flicker_frame) * 2 - 1) * jitter * envelope;
            x += nx * offset;
            y += ny * offset;
        }

        points.push({ x, y });
    }

    return points;
}

function stroke_path(ctx: CanvasRenderingContext2D, points: { x: number; y: number }[], color: string, width: number, alpha: number) {
    if (points.length < 2) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
        ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
    ctx.restore();
}

export class draw_fx_thunder_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        for (const e of manager.query(["fx_thunder"])) {
            const bolt = e.components.fx_thunder!;

            if (tick < bolt.created_at_tick) continue;

            if (bolt.follow_entity_id != null) {
                const target = manager.get(bolt.follow_entity_id);
                const loc = target?.components.location;
                if (loc) {
                    bolt.end_x = loc.x.value;
                    bolt.end_y = loc.y.value;
                }
            }

            let transparency = bolt.min_transparency;
            if (bolt.released_at_tick !== null) {
                const linger_t = clamp((tick - bolt.released_at_tick) / Math.max(1, bolt.linger_ticks), 0, 1);
                transparency = lerp(bolt.min_transparency, bolt.max_transparency, linger_t);
            }

            const alpha = 1 - clamp(transparency, 0, 1);
            if (alpha <= 0.02) continue;

            const points = build_bolt_path(
                bolt.start_x,
                bolt.start_y,
                bolt.end_x,
                bolt.end_y,
                bolt.segment_count,
                bolt.jitter,
                bolt.seed,
                tick,
            );

            const [core, mid, glow] = bolt.colors;
            stroke_path(this.ctx, points, glow, bolt.width + 8, alpha * 0.25);
            stroke_path(this.ctx, points, mid, bolt.width + 3, alpha * 0.55);
            stroke_path(this.ctx, points, core, bolt.width, alpha);

            const tip_pulse = 0.5 + 0.5 * hash01(bolt.seed, 99, Math.floor(tick / 2));
            this.ctx.save();
            this.ctx.globalAlpha = alpha * tip_pulse;
            this.ctx.fillStyle = core;
            this.ctx.beginPath();
            this.ctx.arc(bolt.end_x, bolt.end_y, bolt.width * 1.2, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.beginPath();
            this.ctx.arc(bolt.start_x, bolt.start_y, bolt.width * 0.9, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
    }
}
