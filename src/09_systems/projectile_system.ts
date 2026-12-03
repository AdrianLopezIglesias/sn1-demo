import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";

export class projectile_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const queues = manager.query(["command_queue"]);
        if (queues.length === 0) return;
        const queue = queues[0].components.command_queue!;

        const projectiles = manager.query(["action", "location"]);
        const solid_entities = manager.query(["location", "collision"]);

        for (const proj of projectiles) {
            const action = proj.components.action!;
            if (action.type !== "travel") continue;

            const loc = proj.components.location!;

            const max_step_size = 5;
            let remaining_movement = Math.min(action.speed, action.distance_left);
            let projectile_destroyed = false;

            while (remaining_movement > 0 && !projectile_destroyed) {
                const current_step = Math.min(max_step_size, remaining_movement);

                loc.x.set(loc.x.value + action.direction.x * current_step);
                loc.y.set(loc.y.value + action.direction.y * current_step);

                action.distance_left -= current_step;
                remaining_movement -= current_step;

                const is_healing = action.damage < 0;

                for (const entity of solid_entities) {
                    if (entity.id === proj.id) continue;

                    const team = entity.components.team;

                    if (is_healing) {
                        if (team && team.id !== action.source_team_id) continue;

                        const hp = entity.components.hp;
                        if (hp && hp.current >= hp.max) continue;
                    } else {
                        if (team && team.id === action.source_team_id) continue;
                    }

                    const e_loc = entity.components.location!;
                    const e_col = entity.components.collision!;

                    let is_hit = false;

                    if (e_col.shape === "circle") {
                        const c_x = e_loc.x.value + e_col.radius;
                        const c_y = e_loc.y.value + e_col.radius;
                        const dx = c_x - loc.x.value;
                        const dy = c_y - loc.y.value;
                        const dist = Math.sqrt(dx * dx + dy * dy);

                        if (dist <= e_col.radius) is_hit = true;
                    } else if (e_col.shape === "rectangle") {
                        if (
                            loc.x.value >= e_loc.x.value &&
                            loc.x.value <= e_loc.x.value + e_col.width &&
                            loc.y.value >= e_loc.y.value &&
                            loc.y.value <= e_loc.y.value + e_col.height
                        ) {
                            is_hit = true;
                        }
                    }

                    if (is_hit) {
                        if (entity.components.hp) {
                            queue.commands.push({
                                action: "damage_entity",
                                payload: { id: entity.id, amount: action.damage },
                            });
                        }

                        queue.commands.push({
                            action: "destroy_entity",
                            payload: { id: proj.id },
                        });

                        projectile_destroyed = true;
                        break;
                    }
                }
            }

            if (!projectile_destroyed && action.distance_left <= 0) {
                queue.commands.push({ action: "destroy_entity", payload: { id: proj.id } });
            }
        }
    }
}
