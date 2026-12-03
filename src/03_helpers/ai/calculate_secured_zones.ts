import type { nav_mesh_generator_definition } from "../map/nav_mesh_generator";
import type { team_zone_memory_component_type } from "../../01_types/components/team_zone_memory_component";

export function get_secured_depth(
    start_region: number,
    target_region: number,
    nav_mesh: nav_mesh_generator_definition,
    memory: team_zone_memory_component_type,
): number {
    if (start_region === target_region) return 0;

    const queue = [{ id: start_region, depth: 0 }];
    const visited = new Set<number>();
    visited.add(start_region);

    let head = 0;
    while (head < queue.length) {
        const current = queue[head++];

        if (current.id === target_region) {
            return current.depth;
        }

        const neighbors = nav_mesh.region_graph.get(current.id);
        if (!neighbors) continue;

        for (const next_id of neighbors) {
            if (visited.has(next_id)) continue;

            const zone_data = memory.zones.get(next_id);
            const has_enemies = zone_data && zone_data.enemy_count > 0;

            const cost = has_enemies ? 5 : 1; // Penalize enemy zones

            visited.add(next_id);
            queue.push({ id: next_id, depth: current.depth + cost });
        }
    }

    return Infinity;
}

export function get_route_danger(
    start_region: number,
    target_region: number,
    nav_mesh: nav_mesh_generator_definition,
    memory: team_zone_memory_component_type,
): number {
    if (start_region === target_region) return 0;
    if (start_region === 0 || target_region === 0) return 0;

    const distances = new Map<number, number>();
    const queue = new Set<number>();

    for (const region_id of nav_mesh.region_graph.keys()) {
        distances.set(region_id, Infinity);
        queue.add(region_id);
    }
    distances.set(start_region, 0);

    while (queue.size > 0) {
        let current = -1;
        let min_val = Infinity;

        for (const id of queue) {
            const d = distances.get(id)!;
            if (d < min_val) {
                min_val = d;
                current = id;
            }
        }

        if (current === -1 || current === target_region) break;
        queue.delete(current);

        const neighbors = nav_mesh.region_graph.get(current);
        if (!neighbors) continue;

        for (const neighbor of neighbors) {
            if (!queue.has(neighbor)) continue;

            const zone_data = memory.zones.get(neighbor);

            // Rule: Route danger score is equal to the sum of all enemies seen in the route
            const enemies = zone_data ? zone_data.enemy_count : 0;
            const alt = distances.get(current)! + enemies + 0.1; // 0.1 prevents wandering aimlessly when enemies = 0

            if (alt < distances.get(neighbor)!) {
                distances.set(neighbor, alt);
            }
        }
    }

    const path_cost = distances.get(target_region);
    if (path_cost === Infinity || path_cost === undefined) {
        return 0; // Unreachable
    }

    // Rule: Route danger includes the danger of the end zone's neighbors
    let target_neighborhood_danger = 0;
    const target_neighbors = nav_mesh.region_graph.get(target_region);

    if (target_neighbors) {
        for (const neighbor_id of target_neighbors) {
            const n_data = memory.zones.get(neighbor_id);
            if (n_data) {
                target_neighborhood_danger += n_data.enemy_count;
            }
        }
    }

    // Return the total sum: En route enemies + Destination neighbor enemies
    return Math.floor(path_cost + target_neighborhood_danger);
}
