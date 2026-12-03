import type { fire_particle_type, fire_particle_kind_type, fx_fire_component_type } from "../../01_types/components/fx_fire_component";
import { fire_variant_profile, type fire_variant_profile_type } from "./fire_variants";

export function hash01(seed: number, a: number, b: number): number {
    let n = (seed ^ (a * 374761393) ^ (b * 668265263)) >>> 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

function pick_kind(profile: fire_variant_profile_type, u: number): fire_particle_kind_type {
    if (u < profile.smoke_chance) return "smoke";
    if (u < profile.smoke_chance + profile.spark_chance) return "spark";
    if (u < profile.smoke_chance + profile.spark_chance + profile.ember_chance) {
        return "ember";
    }
    return "flame";
}

function spawn_particle(
    fx: fx_fire_component_type,
    profile: fire_variant_profile_type,
    tick: number,
    forced?: fire_particle_kind_type,
): fire_particle_type {
    const i = fx.spawn_index++;
    const u0 = hash01(fx.seed, i, tick);
    const u1 = hash01(fx.seed, i + 19, tick);
    const u2 = hash01(fx.seed, i + 41, tick);
    const u3 = hash01(fx.seed, i + 73, tick);
    const kind = forced ?? pick_kind(profile, u0);

    const width = fx.size * profile.width;
    let x = (u1 - 0.5) * width;
    let y = (u2 - 0.8) * fx.size * 0.1;

    if (profile.id === "pool" || profile.id === "ember") {
        x = (u1 - 0.5) * width;
        y = (u2 - 0.5) * fx.size * 0.08;
    }
    if (profile.id === "jet" || profile.id === "candle" || profile.id === "torch") {
        x = (u1 - 0.5) * width * 0.55;
        y = (u2 - 0.5) * fx.size * 0.04;
    }
    if (profile.id === "wisps" || profile.id === "mana_wisp") {
        const tongues = profile.id === "mana_wisp" ? 6 : 3;
        const wisp = Math.floor(u1 * tongues);
        const ang = wisp * ((Math.PI * 2) / tongues);
        x = Math.cos(ang) * width * 0.45 + (u2 - 0.5) * width * 0.2;
        y = -fx.size * 0.12 * wisp + (u3 - 0.5) * fx.size * 0.08;
    }

    let vx = (u3 - 0.5) * profile.spread * 0.7;
    let vy = -profile.rise * (0.5 + u2 * 0.65) * (0.55 + fx.intensity * 0.45);

    if (kind === "spark") {
        vx *= 1.9;
        vy *= 1.35;
    } else if (kind === "smoke") {
        vx *= 1.15;
        vy *= 0.32;
    } else if (kind === "ember") {
        vx *= 0.8;
        vy *= 0.38;
    }

    if (profile.id === "burst") {
        const ang = u1 * Math.PI * 2;
        const spd = profile.rise * (0.7 + u2 * 0.9);
        vx = Math.cos(ang) * spd * 0.85;
        vy = Math.sin(ang) * spd * 0.5 - profile.rise * 0.4;
    }

    const life_scale = kind === "spark" ? 0.55 : kind === "smoke" ? 1.25 : 1;
    const life = Math.max(6, lerp(profile.life_min, profile.life_max, u3) * life_scale);
    const size_mul = kind === "smoke" ? 1.8 : kind === "spark" ? 0.28 : kind === "ember" ? 0.45 : 1;
    const heat = kind === "spark" ? 0.95 : kind === "smoke" ? 0.12 : 0.35 + u0 * 0.65;

    return {
        x,
        y,
        vx,
        vy,
        life,
        max_life: life,
        size: Math.max(1.2, fx.size * 0.12 * size_mul * (0.7 + u2 * 0.6)),
        heat,
        kind,
        phase: u0 * Math.PI * 2,
        stretch: profile.stretch,
        wisp: Math.floor(u1 * (profile.id === "mana_wisp" ? 6 : 3)),
    };
}

/** steps = how many ticks this one call stands for (1 at normal speed; more when the sim runs fast). */
function step_particle(
    p: fire_particle_type,
    fx: fx_fire_component_type,
    profile: fire_variant_profile_type,
    tick: number,
    steps: number,
): void {
    const speed = (fx.speed > 0 ? fx.speed : 1) * steps;
    p.life -= steps;
    p.x += p.vx * speed;
    p.y += p.vy * speed;
    p.x += Math.sin(p.phase + tick * 0.11) * profile.sway * 0.16 * speed;

    if (p.kind === "flame") {
        p.vx += -p.x * profile.taper * 0.014 * steps;
    }

    if (profile.id === "crown" && p.y < -fx.size * 0.42) {
        p.vx += (p.x >= 0 ? 1 : -1) * profile.crown_spread * 0.045 * steps;
        p.vy *= Math.pow(0.9, steps);
    }

    if (profile.id === "wisps" || profile.id === "mana_wisp") {
        const orbit = profile.id === "mana_wisp" ? 0.008 : 0.034;
        const bob = profile.id === "mana_wisp" ? 0.012 : 0.05;
        const pull = profile.id === "mana_wisp" ? 0.008 : 0.022;
        const tongue_step = (Math.PI * 2) / (profile.id === "mana_wisp" ? 6 : 3);
        const ang = tick * orbit + p.wisp * tongue_step;
        const tx = Math.cos(ang) * fx.size * profile.width * 0.55;
        const ty = -fx.size * (0.18 + p.wisp * 0.24) + Math.sin(tick * bob + p.wisp) * fx.size * 0.1;
        p.vx += (tx - p.x) * Math.min(1, pull * steps);
        p.vy += (ty - p.y) * Math.min(1, pull * 0.7 * steps);
    }

    if (p.kind === "ember") p.vy += 0.014 * steps;
    if (p.kind === "smoke") p.vx *= Math.pow(0.99, steps);

    p.vx *= Math.pow(0.984, steps);
    p.vy *= Math.pow(0.988, steps);
}

export function step_fire(fx: fx_fire_component_type, tick: number, steps: number = 1): void {
    steps = Math.max(1, steps);
    const profile = fire_variant_profile(fx.variant);
    const age = tick - fx.created_at_tick;
    if (age < 0) return;

    let fade = 1;
    if (fx.duration_ticks > 0) {
        const t = age / fx.duration_ticks;
        if (t >= 1) {
            fx.particles = [];
            return;
        }
        if (t > 0.72) fade = 1 - (t - 0.72) / 0.28;
    }

    const next: fire_particle_type[] = [];
    for (const p of fx.particles) {
        step_particle(p, fx, profile, tick, steps);
        if (p.life > 0) next.push(p);
    }
    fx.particles = next;

    const cap = Math.max(4, Math.round(profile.max_particles * Math.max(0.35, fx.intensity)));
    const rate = profile.spawn_rate * Math.max(0.15, fx.intensity) * fade;
    fx.spawn_acc += rate * steps;

    while (fx.spawn_acc >= 1 && fx.particles.length < cap) {
        fx.spawn_acc -= 1;
        fx.particles.push(spawn_particle(fx, profile, tick));
    }

    if (profile.burst_period_ticks > 0) {
        const speed = fx.speed > 0 ? fx.speed : 1;
        const period = Math.max(8, Math.round(profile.burst_period_ticks / speed));
        const phase = age % period;
        // Burst if any of the covered ticks fell in the 3-tick burst window.
        if (phase < 3 + steps - 1) {
            const extra = Math.round(7 * fx.intensity * fade);
            for (let i = 0; i < extra && fx.particles.length < cap; i++) {
                const kind: fire_particle_kind_type = i % 3 === 0 ? "spark" : "flame";
                fx.particles.push(spawn_particle(fx, profile, tick, kind));
            }
        }
    }
}

export function prewarm_fire(fx: fx_fire_component_type, ticks: number): void {
    const start = fx.created_at_tick;
    for (let i = 0; i < ticks; i++) {
        step_fire(fx, start + i);
    }
}
