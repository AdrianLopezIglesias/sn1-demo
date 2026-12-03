import { type system_type } from "../02_engine/tick_engine";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import { clamp } from "../03_helpers/math/clamp";
import type { collision_circle_type, collision_rect_type } from "../01_types/components/collision_component";
import { get_entity_center } from "../03_helpers/math/geometry";
import type { nav_mesh_generator_definition } from "../03_helpers/map/nav_mesh_generator";

/**
 * Dynamic↔dynamic separation + static colliders + navmesh wall push.
 * Dungeon rock is mostly visual; walls come from the nav grid.
 */
export class collision_system_definition implements system_type {
    update(manager: entity_manager_definition): void {
        const dynamic_units = manager.query(["location", "collision", "chunk"]).filter((u) => !u.components.collision!.is_static);
        const entity_map = new Map(dynamic_units.map((u) => [u.id, u]));

        // Only small static props (pillars / plinths) — not map-fill rock
        const static_obstacles = manager.query(["location", "collision"]).filter((u) => {
            if (!u.components.collision!.is_static) return false;
            const col = u.components.collision!;
            if (col.shape === "rectangle") {
                // Skip large wall slabs (dungeon fill)
                if (col.width > 48 || col.height > 48) return false;
            }
            return true;
        });

        const nav_meshes = manager.query(["nav_mesh"]);
        const nav_mesh = nav_meshes.length > 0 ? (nav_meshes[0].components.nav_mesh!.generator as nav_mesh_generator_definition) : null;

        for (const unit of dynamic_units) {
            const chunk = unit.components.chunk!;
            if (chunk.x === null || chunk.y === null) continue;

            const loc1 = unit.components.location!;
            const col1 = unit.components.collision!;

            // Dynamic vs dynamic (spatial)
            for (let ox = -1; ox <= 1; ox++) {
                for (let oy = -1; oy <= 1; oy++) {
                    const key = `${chunk.x + ox},${chunk.y + oy}`;
                    const others = manager.spatial_grid.get(key);
                    if (!others) continue;

                    for (const other_id of others) {
                        if (other_id <= unit.id) continue;
                        const other = entity_map.get(other_id);
                        if (!other) continue;
                        this.resolve_collision(loc1, other.components.location!, col1, other.components.collision!);
                    }
                }
            }

            // Dynamic vs small static props
            for (const static_obs of static_obstacles) {
                this.resolve_collision(loc1, static_obs.components.location!, col1, static_obs.components.collision!);
            }

            // Navmesh wall collision (dungeon rock)
            if (nav_mesh) {
                this.resolve_navmesh_walls(unit, nav_mesh);
            }
        }
    }

    /** Push circle units out of blocked nav cells. */
    private resolve_navmesh_walls(unit: any, nav_mesh: nav_mesh_generator_definition) {
        const col = unit.components.collision!;
        if (col.shape !== "circle") return;

        const loc = unit.components.location!;
        const radius = col.radius;
        const center = get_entity_center(unit);

        // Sample center + ring
        const samples = [
            { x: center.x, y: center.y },
            { x: center.x + radius, y: center.y },
            { x: center.x - radius, y: center.y },
            { x: center.x, y: center.y + radius },
            { x: center.x, y: center.y - radius },
        ];

        let push_x = 0;
        let push_y = 0;
        let hits = 0;

        for (const s of samples) {
            if (!nav_mesh.is_blocked_world(s.x, s.y, false)) continue;
            // Push toward nearest walkable from sample
            const walk = nav_mesh.nearest_walkable(s.x, s.y, 12);
            const dx = walk.x - s.x;
            const dy = walk.y - s.y;
            const d = Math.sqrt(dx * dx + dy * dy) || 1;
            push_x += dx / d;
            push_y += dy / d;
            hits++;
        }

        if (hits === 0) return;

        // Also if center itself blocked, hard snap toward walkable
        if (nav_mesh.is_blocked_world(center.x, center.y, false)) {
            const walk = nav_mesh.nearest_walkable(center.x, center.y, 20);
            loc.x.set(walk.x - radius);
            loc.y.set(walk.y - radius);
            return;
        }

        const mag = Math.sqrt(push_x * push_x + push_y * push_y) || 1;
        const strength = Math.min(radius * 0.85, 4);
        loc.x.set(loc.x.value + (push_x / mag) * strength);
        loc.y.set(loc.y.value + (push_y / mag) * strength);
    }

    private resolve_collision(loc1: any, loc2: any, col1: any, col2: any) {
        const is_c1 = col1.shape === "circle";
        const is_c2 = col2.shape === "circle";

        if (is_c1 && is_c2) {
            const c1 = col1 as collision_circle_type;
            const c2 = col2 as collision_circle_type;

            const c1_x = loc1.x.value + c1.radius;
            const c1_y = loc1.y.value + c1.radius;
            const c2_x = loc2.x.value + c2.radius;
            const c2_y = loc2.y.value + c2.radius;

            let dx = c1_x - c2_x;
            let dy = c1_y - c2_y;
            let dist = Math.sqrt(dx * dx + dy * dy);
            const min_dist = c1.radius + c2.radius;

            if (dist === 0) {
                dx = 0.1;
                dist = 0.1;
            }

            if (dist < min_dist) {
                const overlap = min_dist - dist;
                const push_x = (dx / dist) * overlap;
                const push_y = (dy / dist) * overlap;
                this.apply_push(loc1, loc2, col1, col2, push_x, push_y);
            }
        } else if (!is_c1 && !is_c2) {
            const r1 = col1 as collision_rect_type;
            const r2 = col2 as collision_rect_type;

            const r1_l = loc1.x.value;
            const r1_r = loc1.x.value + r1.width;
            const r1_t = loc1.y.value;
            const r1_b = loc1.y.value + r1.height;

            const r2_l = loc2.x.value;
            const r2_r = loc2.x.value + r2.width;
            const r2_t = loc2.y.value;
            const r2_b = loc2.y.value + r2.height;

            if (r1_l < r2_r && r1_r > r2_l && r1_t < r2_b && r1_b > r2_t) {
                const o_l = r1_r - r2_l;
                const o_r = r2_r - r1_l;
                const o_t = r1_b - r2_t;
                const o_b = r2_b - r1_t;

                const min_o = Math.min(o_l, o_r, o_t, o_b);
                let push_x = 0,
                    push_y = 0;

                if (min_o === o_l) push_x = -o_l;
                else if (min_o === o_r) push_x = o_r;
                else if (min_o === o_t) push_y = -o_t;
                else push_y = o_b;

                this.apply_push(loc1, loc2, col1, col2, push_x, push_y);
            }
        } else {
            const circ = (is_c1 ? col1 : col2) as collision_circle_type;
            const rect = (is_c1 ? col2 : col1) as collision_rect_type;
            const c_loc = is_c1 ? loc1 : loc2;
            const r_loc = is_c1 ? loc2 : loc1;

            const cx = c_loc.x.value + circ.radius;
            const cy = c_loc.y.value + circ.radius;

            const rx = r_loc.x.value;
            const ry = r_loc.y.value;
            const rw = rect.width;
            const rh = rect.height;

            const near_x = clamp(cx, rx, rx + rw);
            const near_y = clamp(cy, ry, ry + rh);

            let dx = cx - near_x;
            let dy = cy - near_y;
            let dist = Math.sqrt(dx * dx + dy * dy);

            let push_x = 0,
                push_y = 0;

            if (dist === 0) {
                const d_l = cx - rx;
                const d_r = rx + rw - cx;
                const d_t = cy - ry;
                const d_b = ry + rh - cy;

                const min = Math.min(d_l, d_r, d_t, d_b);

                if (min === d_l) push_x = -(d_l + circ.radius);
                else if (min === d_r) push_x = d_r + circ.radius;
                else if (min === d_t) push_y = -(d_t + circ.radius);
                else push_y = d_b + circ.radius;
            } else if (dist < circ.radius) {
                const overlap = circ.radius - dist;
                push_x = (dx / dist) * overlap;
                push_y = (dy / dist) * overlap;
            }

            if (push_x !== 0 || push_y !== 0) {
                if (is_c1) this.apply_push(loc1, loc2, col1, col2, push_x, push_y);
                else this.apply_push(loc1, loc2, col1, col2, -push_x, -push_y);
            }
        }
    }

    private apply_push(loc1: any, loc2: any, col1: any, col2: any, push_x: number, push_y: number) {
        const w1 = col1.is_static ? 0 : col2.is_static ? 1 : 0.5;
        const w2 = col2.is_static ? 0 : col1.is_static ? 1 : 0.5;

        loc1.x.set(loc1.x.value + push_x * w1);
        loc1.y.set(loc1.y.value + push_y * w1);

        loc2.x.set(loc2.x.value - push_x * w2);
        loc2.y.set(loc2.y.value - push_y * w2);
    }
}
