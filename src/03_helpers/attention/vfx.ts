import type { vfx_particle_type, vfx_shockwave_type } from "../../01_types/components/vfx_particle";
import type { attention_state_component_type } from "../../01_types/components/attention_state_component";
import { sim_config } from "../../../sim_config";

function push_particle(attention: attention_state_component_type, p: vfx_particle_type) {
    // Soft cap so long sessions stay smooth
    if (attention.particles.length > 400) {
        attention.particles.splice(0, attention.particles.length - 360);
    }
    attention.particles.push(p);
}

export function spawn_ballistic_trail(attention: attention_state_component_type, x: number, y: number, tick: number) {
    for (let i = 0; i < 3; i++) {
        const ang = Math.random() * Math.PI * 2;
        const sp = 0.2 + Math.random() * 0.8;
        push_particle(attention, {
            x: x + (Math.random() - 0.5) * 4,
            y: y + (Math.random() - 0.5) * 4,
            vx: Math.cos(ang) * sp * 0.3,
            vy: Math.sin(ang) * sp * 0.3 - 0.15,
            life: 18 + Math.random() * 14,
            max_life: 32,
            size: 2 + Math.random() * 3,
            r: 240,
            g: 190 + Math.random() * 40,
            b: 100,
            kind: "ember",
        });
    }
    // soft smoke puff
    push_particle(attention, {
        x,
        y,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -0.25 - Math.random() * 0.2,
        life: 28,
        max_life: 28,
        size: 5 + Math.random() * 4,
        r: 80,
        g: 70,
        b: 60,
        kind: "smoke",
    });
    void tick;
}

export function spawn_ballistic_impact(attention: attention_state_component_type, x: number, y: number) {
    const rings = sim_config.attention.ballistic.rings;
    const count = sim_config.attention.ballistic.particle_count;
    const outer = rings.length ? rings[rings.length - 1].radius : 80;

    // Bright flash
    push_particle(attention, {
        x,
        y,
        vx: 0,
        vy: 0,
        life: 10,
        max_life: 10,
        size: 22,
        r: 255,
        g: 240,
        b: 200,
        kind: "flash",
    });

    // Shockwave rings matching blast rings
    for (let i = 0; i < rings.length; i++) {
        const ring = rings[i];
        const hot = i === 0;
        attention.shockwaves.push({
            x,
            y,
            radius: ring.radius * 0.15,
            max_radius: ring.radius,
            life: 22 + i * 6,
            max_life: 22 + i * 6,
            r: hot ? 255 : 220 - i * 30,
            g: hot ? 200 : 160 - i * 20,
            b: hot ? 100 : 90,
            lineWidth: hot ? 3.5 : 2,
        });
    }

    // Embers + sparks flying out
    for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 1.2 + Math.random() * 4.5;
        const is_spark = Math.random() > 0.55;
        const life = is_spark ? 16 + Math.random() * 18 : 22 + Math.random() * 28;
        push_particle(attention, {
            x,
            y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            life,
            max_life: life,
            size: is_spark ? 1.5 + Math.random() * 2 : 2.5 + Math.random() * 4,
            r: is_spark ? 255 : 230 + Math.random() * 25,
            g: is_spark ? 220 : 140 + Math.random() * 60,
            b: is_spark ? 140 : 60 + Math.random() * 40,
            kind: is_spark ? "spark" : "ember",
        });
    }

    // Smoke bloom
    for (let i = 0; i < 14; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 0.4 + Math.random() * 1.4;
        const life = 35 + Math.random() * 30;
        push_particle(attention, {
            x: x + Math.cos(ang) * Math.random() * 10,
            y: y + Math.sin(ang) * Math.random() * 10,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 0.2,
            life,
            max_life: life,
            size: 6 + Math.random() * 10,
            r: 70 + Math.random() * 30,
            g: 60 + Math.random() * 25,
            b: 50 + Math.random() * 20,
            kind: "smoke",
        });
    }

    // Outer dust ring burst
    for (let i = 0; i < 20; i++) {
        const ang = (i / 20) * Math.PI * 2 + Math.random() * 0.2;
        const speed = outer * 0.04 + Math.random() * 1.2;
        push_particle(attention, {
            x,
            y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            life: 20 + Math.random() * 12,
            max_life: 32,
            size: 2 + Math.random() * 2,
            r: 200,
            g: 160,
            b: 100,
            kind: "spark",
        });
    }
}

export function tick_vfx(attention: attention_state_component_type) {
    // Particles
    const next: vfx_particle_type[] = [];
    for (const p of attention.particles) {
        p.life -= 1;
        if (p.life <= 0) continue;
        p.x += p.vx;
        p.y += p.vy;
        if (p.kind === "ember" || p.kind === "spark") {
            p.vy += 0.04; // gravity
            p.vx *= 0.985;
            p.vy *= 0.985;
        } else if (p.kind === "smoke") {
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.size += 0.12;
        } else if (p.kind === "flash") {
            p.size *= 1.08;
        }
        next.push(p);
    }
    attention.particles = next;

    // Shockwaves expand
    const waves: vfx_shockwave_type[] = [];
    for (const w of attention.shockwaves) {
        w.life -= 1;
        if (w.life <= 0) continue;
        const t = 1 - w.life / w.max_life;
        w.radius = w.max_radius * (0.2 + t * 0.85);
        waves.push(w);
    }
    attention.shockwaves = waves;
}
