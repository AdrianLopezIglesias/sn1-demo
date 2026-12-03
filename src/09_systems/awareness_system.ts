import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { check_line_of_sight, get_entity_center } from "../03_helpers/math/geometry";
import { sim_config } from "../../sim_config";

export class awareness_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const units = manager.query(["location", "chunk", "sight", "team", "awareness"]);
        const nav_meshes = manager.query(["nav_mesh"]);

        if (nav_meshes.length === 0) return;
        const nav_mesh = nav_meshes[0].components.nav_mesh!.generator;

        const all_targets = manager.query(["location", "team"]);
        const target_map = new Map(all_targets.map((u) => [u.id, u]));

        for (const unit of units) {
            const chunk = unit.components.chunk!;
            const sight = unit.components.sight!;
            const my_team = unit.components.team!;
            const awareness = unit.components.awareness!;

            if (chunk.x === null || chunk.y === null) continue;

            awareness.known_enemies.clear();
            awareness.known_allies.clear();

            const my_center = get_entity_center(unit);

            const min_cx = Math.floor((my_center.x - sight.range) / sim_config.chunk_size);
            const max_cx = Math.floor((my_center.x + sight.range) / sim_config.chunk_size);
            const min_cy = Math.floor((my_center.y - sight.range) / sim_config.chunk_size);
            const max_cy = Math.floor((my_center.y + sight.range) / sim_config.chunk_size);

            const sight_range_sq = sight.range * sight.range;

            for (let cx = min_cx; cx <= max_cx; cx++) {
                for (let cy = min_cy; cy <= max_cy; cy++) {
                    const check_key = `${cx},${cy}`;
                    const entities_in_chunk = manager.spatial_grid.get(check_key);

                    if (!entities_in_chunk) continue;

                    for (const target_id of entities_in_chunk) {
                        if (target_id === unit.id) continue;

                        const target = target_map.get(target_id);
                        if (!target) continue;

                        const target_center = get_entity_center(target);
                        const dx = target_center.x - my_center.x;
                        const dy = target_center.y - my_center.y;
                        const dist_sq = dx * dx + dy * dy;

                        if (dist_sq <= sight_range_sq) {
                            if (!check_line_of_sight(my_center.x, my_center.y, target_center.x, target_center.y, nav_mesh)) {
                                continue;
                            }

                            const target_team = target.components.team!;
                            if (target_team.id === my_team.id) {
                                awareness.known_allies.add(target_id);
                            } else {
                                awareness.known_enemies.add(target_id);
                            }
                        }
                    }
                }
            }
        }
    }
}
