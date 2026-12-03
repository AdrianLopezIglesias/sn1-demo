import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { sim_config, ballistic_damage_at, ballistic_outer_radius } from "../../sim_config";
import { get_entity_center } from "../03_helpers/math/geometry";
import type { attention_state_component_type } from "../01_types/components/attention_state_component";
import { spawn_ballistic_impact, spawn_ballistic_trail } from "../03_helpers/attention/vfx";

/**
 * Moves ballistic markers toward impact, applies multi-ring damage,
 * and spawns trail / explosion VFX.
 */
export class ballistic_system_definition implements system_type {
    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        if (!sim_config.attention.enabled) return;

        const missiles = manager.query(["ballistic", "location"]);
        if (missiles.length === 0) return;

        const states = manager.query(["attention_state"]);
        const attention = states[0]?.components.attention_state as attention_state_component_type | undefined;

        const cfg = sim_config.attention.ballistic;
        const units = manager.query(["hp", "team", "location", "collision"]);
        const outer = ballistic_outer_radius();

        const to_destroy: number[] = [];

        for (const m of missiles) {
            const b = m.components.ballistic!;
            const loc = m.components.location!;
            const duration = Math.max(1, b.impact_tick - b.spawn_tick);
            const t = Math.min(1, (tick - b.spawn_tick) / duration);

            const ease = t * t;
            const nx = b.start_x + (b.target_x - b.start_x) * ease;
            const ny = b.start_y + (b.target_y - b.start_y) * ease;
            loc.x.set(nx);
            loc.y.set(ny);

            // Trail embers while flying
            if (attention && tick - b.last_trail_tick >= cfg.trail_every_ticks) {
                b.last_trail_tick = tick;
                spawn_ballistic_trail(attention, nx, ny, tick);
            }

            if (tick < b.impact_tick) continue;

            // --- Impact: ring-based damage ---
            let hits = 0;
            let total_dmg = 0;
            let core_hits = 0;
            for (const u of units) {
                if (u.components.team!.id === b.source_team_id) continue;
                const hp = u.components.hp!;
                if (hp.current <= 0) continue;

                const c = get_entity_center(u);
                const dist = Math.hypot(c.x - b.target_x, c.y - b.target_y);
                const dmg = ballistic_damage_at(dist);
                if (dmg <= 0) continue;

                hits += 1;
                if (dist <= (cfg.rings[0]?.radius ?? 0)) core_hits += 1;
                const dealt = Math.min(hp.current, dmg);
                hp.current -= dmg;
                total_dmg += dealt;
            }

            if (attention) {
                spawn_ballistic_impact(attention, b.target_x, b.target_y);

                if (hits >= cfg.min_hits_for_success) {
                    attention.crises_handled += 1;
                    attention.score += 1 + (core_hits > 0 ? 1 : 0);
                    attention.hope = Math.min(attention.max_hope, attention.hope + sim_config.attention.success_hope);
                    attention.feedback = {
                        text:
                            core_hits > 0
                                ? `Core blast · ${hits} hit (−${Math.round(total_dmg)})`
                                : `Ballistic · ${hits} hit (−${Math.round(total_dmg)})`,
                        color: "#a8d4b0",
                        expires_at: tick + 120,
                    };
                } else {
                    attention.wastes += 1;
                    attention.score -= sim_config.attention.waste_multiplier;
                    attention.hope = Math.max(0, attention.hope - sim_config.attention.waste_hope);
                    attention.feedback = {
                        text:
                            hits === 0
                                ? `Ballistic miss  (−${sim_config.attention.waste_multiplier})`
                                : `Thin hit ×${hits}  (−${sim_config.attention.waste_multiplier})`,
                        color: "#e8a0a0",
                        expires_at: tick + 120,
                    };
                }
            }

            // Keep outer radius in sync for any lingering draw this frame
            b.radius = outer;
            to_destroy.push(m.id);
        }

        for (const id of to_destroy) {
            manager.destroy(id);
        }
    }
}
