import { type system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { sim_config } from "../../sim_config";

export class zone_reporting_system_definition implements system_type {
    update(manager: entity_manager_definition, _rng: rng_definition, tick: number) {
        const nav_meshes = manager.query(["nav_mesh"]);
        if (nav_meshes.length === 0) return;
        const nav_mesh = nav_meshes[0].components.nav_mesh!.generator;

        const players = manager.query(["player", "team_zone_memory"]);
        const units = manager.query(["awareness", "team"]);
        const targets = manager.query(["location"]);

        const target_map = new Map<number, (typeof targets)[0]>();
        for (let i = 0; i < targets.length; i++) {
            target_map.set(targets[i].id, targets[i]);
        }

        for (const p of players) {
            const team_id = p.components.player!.team_id;
            const mem = p.components.team_zone_memory!.zones;

            const current_seen = new Map<number, number>();

            for (const unit of units) {
                if (unit.components.team!.id !== team_id) continue;

                const enemies = unit.components.awareness!.known_enemies;
                for (const enemy_id of enemies) {
                    const enemy = target_map.get(enemy_id);
                    if (!enemy) continue;

                    const loc = enemy.components.location!;
                    const gx = Math.floor(loc.x.value / sim_config.navmesh_cell_size);
                    const gy = Math.floor(loc.y.value / sim_config.navmesh_cell_size);

                    if (gx < 0 || gx >= nav_mesh.cols || gy < 0 || gy >= nav_mesh.rows) continue;

                    const region_id = nav_mesh.region_map[gx][gy];
                    if (region_id === 0) continue;

                    current_seen.set(region_id, (current_seen.get(region_id) || 0) + 1);
                }
            }

            for (const [region_id, currentEnemies] of current_seen.entries()) {
                const record = mem.get(region_id) || { last_seen_tick: 0, enemy_count: 0 };

                if (currentEnemies > record.enemy_count) {
                    record.enemy_count = currentEnemies;
                    record.last_seen_tick = tick;
                } else if (currentEnemies <= record.enemy_count && tick - record.last_seen_tick > 5000) {
                    record.enemy_count = currentEnemies;
                    record.last_seen_tick = tick;
                } else if (currentEnemies === record.enemy_count) {
                    record.last_seen_tick = tick;
                }

                mem.set(region_id, record);
            }

            for (const [region_id, record] of mem.entries()) {
                if (!current_seen.has(region_id)) {
                    if (record.enemy_count > 0 && tick - record.last_seen_tick > 5000) {
                        record.enemy_count = 0;
                        record.last_seen_tick = tick;
                    }
                }
            }
        }
    }
}
