import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { check_line_of_sight, get_entity_center } from "../03_helpers/math/geometry";
import { sim_config } from "../../sim_config";

export class attack_system_definition implements system_type {
    update(manager: entity_manager_definition, rng: rng_definition, tick: number): void {
        const queues = manager.query(["command_queue"]);
        if (queues.length === 0) return;

        const queue = queues[0].components.command_queue!;
        const attackers = manager.query(["action", "attack", "location", "team", "collision"]);

        const nav_meshes = manager.query(["nav_mesh"]);
        if (nav_meshes.length === 0) return;
        const nav_mesh = nav_meshes[0].components.nav_mesh!.generator;

        // Attention mode: soften AI pressure vs the warden's team
        let ally_team: string | null = null;
        if (sim_config.attention.enabled) {
            const locals = manager.query(["player", "keyboard_input"]);
            if (locals.length > 0) {
                ally_team = locals[0].components.player!.team_id;
            }
        }

        for (const unit of attackers) {
            const action = unit.components.action!;
            if (action.type !== "attack") continue;

            const attack = unit.components.attack!;
            if (tick - attack.last_attack_tick < attack.cooldown_ticks) continue;

            const target = manager.query(["location", "collision"]).find((e) => e.id === action.target_id);
            if (!target) continue;

            const my_center = get_entity_center(unit);
            const target_center = get_entity_center(target);

            const dx = target_center.x - my_center.x + rng.generate_int(-10, 10);
            const dy = target_center.y - my_center.y + rng.generate_int(-10, 10);
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist === 0) continue;

            if (!check_line_of_sight(my_center.x, my_center.y, target_center.x, target_center.y, nav_mesh)) {
                continue;
            }

            attack.last_attack_tick = tick;

            let damage = attack.damage;
            if (sim_config.attention.enabled && ally_team) {
                const is_ally = unit.components.team!.id === ally_team;
                const is_healer = unit.components.personality?.traits.has("healer");
                if (damage < 0) {
                    // Healer ticks — strongly nerfed so player Mend stays the clutch tool
                    const h_mult = is_healer ? (sim_config.attention.healer_heal_mult ?? 0.45) : 1;
                    // damage is negative; mult < 1 reduces heal magnitude
                    damage = Math.min(-0.5, damage * h_mult);
                } else {
                    const mult = is_ally ? sim_config.attention.ally_damage_mult : sim_config.attention.enemy_damage_mult;
                    damage = Math.max(1, Math.round(damage * mult));
                }
            }

            queue.commands.push({
                action: "spawn_projectile",
                payload: {
                    x: my_center.x,
                    y: my_center.y,
                    dir_x: dx / dist,
                    dir_y: dy / dist,
                    damage,
                    team_id: unit.components.team!.id,
                },
            });
        }
    }
}
