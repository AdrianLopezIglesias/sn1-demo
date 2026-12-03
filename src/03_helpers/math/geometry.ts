import type { entity_type } from "../../01_types/entity";
import type { nav_mesh_generator_definition } from "../map/nav_mesh_generator";

export function distance(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
}

export function get_entity_center(entity: entity_type) {
    const loc = entity.components.location!;
    const col = entity.components.collision;

    if (!col) return { x: loc.x.value, y: loc.y.value };

    if (col.shape === "rectangle") {
        return {
            x: loc.x.value + col.width / 2,
            y: loc.y.value + col.height / 2,
        };
    }
    return {
        x: loc.x.value + col.radius,
        y: loc.y.value + col.radius,
    };
}

/**
 * LOS on inflated nav grid (corridors stay passable).
 * `padding` kept for API compat — clearance is already in blocked_inflated.
 */
export function check_line_of_sight(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    nav_mesh: nav_mesh_generator_definition,
    _padding: number = 0,
): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.001) return !nav_mesh.is_blocked_world(x1, y1, true);

    const step = Math.max(2, nav_mesh.cell_size * 0.35);
    const n = Math.max(1, Math.ceil(dist / step));

    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x1 + dx * t;
        const y = y1 + dy * t;
        if (nav_mesh.is_blocked_world(x, y, true)) return false;
    }
    return true;
}

type point_type = { x: number; y: number };

export function get_distance(a: entity_type | point_type, b: entity_type | point_type): number {
    const p1 = "components" in a ? get_entity_center(a as entity_type) : (a as point_type);
    const p2 = "components" in b ? get_entity_center(b as entity_type) : (b as point_type);
    return distance(p1.x, p1.y, p2.x, p2.y);
}
