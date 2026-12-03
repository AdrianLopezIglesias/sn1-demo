import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { get_entity_center, check_line_of_sight } from "../03_helpers/math/geometry";
import type { nav_mesh_generator_definition } from "../03_helpers/map/nav_mesh_generator";
import { effective_speed } from "../03_helpers/rts2/rts2_modifiers";
import { season_mul } from "../03_helpers/rts2/rts2_seasons";
import { rts2_clock } from "../03_helpers/rts2/rts2_clock";
import { is_player_steered } from "../03_helpers/first_person/first_person";

export class steering_system_definition implements system_type {
    update(manager: entity_manager_definition, rng: rng_definition, tick: number): void {
        const movers = manager.query(["location", "path", "action"]);

        const nav_meshes = manager.query(["nav_mesh"]);
        if (nav_meshes.length === 0) return;
        const nav_mesh = nav_meshes[0].components.nav_mesh!.generator as nav_mesh_generator_definition;

        // Dynamics only for separation (not walls / rock)
        const dynamics = manager.query(["location", "collision"]).filter((e) => !e.components.collision!.is_static);

        const season_speed = season_mul(manager, rts2_clock(tick).cycle, "speed_mul");

        for (const unit of movers) {
            // The player walks her; steering leaves her alone.
            if (is_player_steered(unit)) continue;
            const path = unit.components.path!;
            const action = unit.components.action!;
            const col = unit.components.collision;
            const max_speed = effective_speed(unit, tick) * season_speed;

            if (!path.waypoints || path.waypoints.length === 0) {
                action.type = "none";
                continue;
            }

            if (path.current_index >= path.waypoints.length) {
                action.type = "none";
                continue;
            }

            // A lone waypoint at index 0 is an intent the pathfinding system has not turned into a route yet.
            // Walking it straight would push the unit into walls, so wait for the route.
            const is_unrouted_intent = path.waypoints.length === 1 && path.current_index === 0;
            if (is_unrouted_intent) {
                unit.components.action = { type: "none" };
                continue;
            }

            const my_center = get_entity_center(unit);
            const my_radius = col?.shape === "circle" ? col.radius : 5;

            // String-pull look-ahead
            const max_look_ahead = Math.min(path.current_index + 4, path.waypoints.length - 1);
            for (let i = max_look_ahead; i > path.current_index; i--) {
                const future_target = path.waypoints[i];
                if (check_line_of_sight(my_center.x, my_center.y, future_target.x, future_target.y, nav_mesh, my_radius)) {
                    path.current_index = i;
                    break;
                }
            }

            const target = path.waypoints[path.current_index];
            const dx = target.x - my_center.x;
            const dy = target.y - my_center.y;
            const dist_to_target = Math.sqrt(dx * dx + dy * dy);

            const arrival_radius = Math.max(my_radius * 1.8, 8);

            if (dist_to_target < arrival_radius) {
                path.current_index++;
                if (path.current_index >= path.waypoints.length) {
                    unit.components.action = { type: "none" };
                }
                continue;
            }

            let dir_x = dx / dist_to_target;
            let dir_y = dy / dist_to_target;

            // Separation from other units only
            let sep_x = 0;
            let sep_y = 0;
            const separation_radius = my_radius * 4;

            for (const other of dynamics) {
                if (other.id === unit.id) continue;
                const obs_center = get_entity_center(other);
                const odx = my_center.x - obs_center.x;
                const ody = my_center.y - obs_center.y;
                const dist_to_obs = Math.sqrt(odx * odx + ody * ody);
                if (dist_to_obs > 0 && dist_to_obs < separation_radius) {
                    const push_strength = 1 - dist_to_obs / separation_radius;
                    sep_x += (odx / dist_to_obs) * push_strength;
                    sep_y += (ody / dist_to_obs) * push_strength;
                }
            }

            // Soft wall avoidance (sample ahead)
            const look = my_radius * 3 + 10;
            const ax = my_center.x + dir_x * look;
            const ay = my_center.y + dir_y * look;
            if (nav_mesh.is_blocked_world(ax, ay, true)) {
                // Slide along wall: try perpendicular
                const ox = dir_x;
                const oy = dir_y;
                const left_open = !nav_mesh.is_blocked_world(my_center.x - oy * look, my_center.y + ox * look, true);
                const right_open = !nav_mesh.is_blocked_world(my_center.x + oy * look, my_center.y - ox * look, true);
                if (left_open && !right_open) {
                    dir_x = ox - oy * 0.9;
                    dir_y = oy + ox * 0.9;
                } else if (right_open && !left_open) {
                    dir_x = ox + oy * 0.9;
                    dir_y = oy - ox * 0.9;
                } else {
                    // Prefer open space via distance field
                    const cell = nav_mesh.world_to_cell(my_center.x, my_center.y);
                    let best = { dc: 0, dr: 0, d: -1 };
                    for (const [dc, dr] of [
                        [1, 0],
                        [-1, 0],
                        [0, 1],
                        [0, -1],
                    ]) {
                        const nc = cell.c + dc;
                        const nr = cell.r + dr;
                        if (!nav_mesh.in_bounds(nc, nr) || nav_mesh.is_blocked_cell(nc, nr, true)) continue;
                        const d = nav_mesh.distance_field[nc][nr];
                        if (d > best.d) best = { dc, dr, d };
                    }
                    if (best.d >= 0) {
                        dir_x = ox + best.dc * 0.9;
                        dir_y = oy + best.dr * 0.9;
                    }
                }
            }

            const noise_x = rng.generate(-0.05, 0.05);
            const noise_y = rng.generate(-0.05, 0.05);

            dir_x += sep_x * 0.55 + noise_x;
            dir_y += sep_y * 0.55 + noise_y;

            const final_dist = Math.sqrt(dir_x * dir_x + dir_y * dir_y);
            if (final_dist > 0) {
                dir_x /= final_dist;
                dir_y /= final_dist;
            }

            unit.components.action = {
                type: "walk",
                direction: { x: dir_x, y: dir_y },
                distance_left: dist_to_target,
                speed: max_speed,
            };
        }
    }
}
