import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { clamp } from "../03_helpers/math/clamp";

const glyph_count = 8;
const needle_angle = Math.PI / 2;

function angle_near(a: number, b: number): boolean {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d) < 0.28;
}

function fade_alpha(age: number, duration_ticks: number, fade_in_ticks: number, fade_out_ticks: number): number {
    if (age < 0 || age >= duration_ticks) return 0;
    if (fade_in_ticks > 0 && age < fade_in_ticks) return age / fade_in_ticks;
    const fade_out_start = duration_ticks - fade_out_ticks;
    if (fade_out_ticks > 0 && age >= fade_out_start) {
        return 1 - (age - fade_out_start) / fade_out_ticks;
    }
    return 1;
}

function lock_angle(is_plus: boolean, previous: number): number {
    const want = is_plus ? 0 : 1;
    let best = want;
    let best_delta = Infinity;
    for (let i = want; i < glyph_count; i += 2) {
        const target = needle_angle - i * ((Math.PI * 2) / glyph_count);
        let delta = target - previous;
        while (delta <= 0) delta += Math.PI * 2;
        if (delta < best_delta) {
            best_delta = delta;
            best = i;
        }
    }
    return needle_angle - best * ((Math.PI * 2) / glyph_count);
}

function ease_in_out(t: number): number {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function belt_angle(age: number, fade_in_ticks: number, lock_step_ticks: number, locks: boolean[]): number {
    let last_snap = fade_in_ticks;
    let last_angle = 0;
    if (age <= fade_in_ticks) return age * 0.4;
    for (let k = 0; k < locks.length; k++) {
        const lock_at = fade_in_ticks + (k + 1) * lock_step_ticks;
        const snap = lock_angle(locks[k], last_angle);
        if (age < lock_at) {
            const t = clamp((age - last_snap) / Math.max(1, lock_at - last_snap), 0, 1);
            const extra = Math.PI * 6;
            return last_angle + extra * t + (snap - last_angle) * ease_in_out(t);
        }
        last_snap = lock_at;
        last_angle = snap;
    }
    return last_angle;
}

function revealed_locks(age: number, fade_in_ticks: number, lock_step_ticks: number, lock_count: number): number {
    if (age < fade_in_ticks + lock_step_ticks) return 0;
    return Math.min(lock_count, Math.floor((age - fade_in_ticks) / lock_step_ticks));
}

export class draw_fx_power_lock_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        for (const e of manager.query(["location", "fx_power_lock"])) {
            const loc = e.components.location!;
            const fx = e.components.fx_power_lock!;
            const age = tick - fx.created_at_tick;
            const alpha = fade_alpha(age, fx.duration_ticks, fx.fade_in_ticks, fx.fade_out_ticks);
            if (alpha <= 0) continue;
            const x = loc.x.value;
            const y = loc.y.value;
            const belt = belt_angle(age, fx.fade_in_ticks, fx.lock_step_ticks, fx.locks);
            const outer_spin = age * 0.28;
            const inner_spin = age * 0.17;
            const shown = revealed_locks(age, fx.fade_in_ticks, fx.lock_step_ticks, fx.locks.length);

            this.ctx.save();
            this.ctx.globalAlpha = alpha;
            this.draw_ring(x, y, fx.outer_radius, 12, fx.outer_color, outer_spin, 22);
            this.draw_ring(x, y, fx.inner_radius, 9, fx.inner_color, inner_spin, 16);
            this.draw_glyphs(x, y, (fx.outer_radius + fx.inner_radius) / 2, belt, fx.glyph_color, shown > 0);
            this.draw_lock_ripples(x, y + fx.outer_radius, age, fx.fade_in_ticks, fx.lock_step_ticks, shown, fx.locks);
            this.draw_needle(x, y, fx.outer_radius + 16);
            this.draw_tally(x, y + fx.outer_radius + 42, fx.locks, shown);
            this.ctx.restore();
        }
    }

    private draw_ring(x: number, y: number, radius: number, width: number, color: string, spin: number, ticks: number): void {
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = width;
        this.ctx.beginPath();
        this.ctx.arc(x, y, radius, 0, Math.PI * 2);
        this.ctx.stroke();
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(spin);
        this.ctx.strokeStyle = color;
        this.ctx.globalAlpha *= 0.55;
        this.ctx.lineWidth = 2;
        for (let i = 0; i < ticks; i++) {
            const a = (i / ticks) * Math.PI * 2;
            this.ctx.beginPath();
            this.ctx.moveTo(Math.cos(a) * (radius - width), Math.sin(a) * (radius - width));
            this.ctx.lineTo(Math.cos(a) * (radius + width * 0.35), Math.sin(a) * (radius + width * 0.35));
            this.ctx.stroke();
        }
        this.ctx.restore();
    }

    private draw_glyphs(x: number, y: number, radius: number, belt: number, color: string, has_lock: boolean): void {
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        for (let i = 0; i < glyph_count; i++) {
            const a = belt + i * ((Math.PI * 2) / glyph_count);
            const gx = x + Math.cos(a) * radius;
            const gy = y + Math.sin(a) * radius;
            const chosen = has_lock && angle_near(a, needle_angle);
            this.ctx.fillStyle = chosen ? (i % 2 === 0 ? "#7CFFB2" : "#ff6b6b") : color;
            this.ctx.font = chosen ? "800 128px sans-serif" : "700 32px sans-serif";
            this.ctx.fillText(i % 2 === 0 ? "+" : "-", gx, gy);
        }
    }

    private draw_lock_ripples(
        x: number,
        y: number,
        age: number,
        fade_in_ticks: number,
        lock_step_ticks: number,
        shown: number,
        locks: boolean[],
    ): void {
        const life = 28;
        for (let k = 1; k <= shown; k++) {
            const lock_at = fade_in_ticks + k * lock_step_ticks;
            const dt = age - lock_at;
            if (dt < 0 || dt > life) continue;
            const t = dt / life;
            this.ctx.save();
            this.ctx.globalAlpha *= 1 - t;
            this.ctx.strokeStyle = locks[k - 1] ? "#7CFFB2" : "#ff6b6b";
            this.ctx.lineWidth = 10 - t * 7;
            this.ctx.beginPath();
            this.ctx.arc(x, y, 18 + t * 70, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.restore();
        }
    }

    private draw_needle(x: number, y: number, tip: number): void {
        const ny = y + tip;
        this.ctx.fillStyle = "#f4efe4";
        this.ctx.beginPath();
        this.ctx.moveTo(x, y + tip - 28);
        this.ctx.lineTo(x - 12, ny + 6);
        this.ctx.lineTo(x + 12, ny + 6);
        this.ctx.closePath();
        this.ctx.fill();
    }

    private draw_tally(x: number, y: number, locks: boolean[], shown: number): void {
        this.ctx.font = "700 20px sans-serif";
        this.ctx.textAlign = "center";
        this.ctx.textBaseline = "middle";
        const gap = 22;
        const start = x - ((locks.length - 1) * gap) / 2;
        for (let i = 0; i < locks.length; i++) {
            if (i >= shown) {
                this.ctx.fillStyle = "rgba(244,239,228,0.25)";
                this.ctx.fillText(".", start + i * gap, y);
                continue;
            }
            this.ctx.fillStyle = locks[i] ? "#7CFFB2" : "#ff6b6b";
            this.ctx.fillText(locks[i] ? "+" : "-", start + i * gap, y);
        }
    }
}
