import type { system_type } from "../02_engine/tick_engine";
import {
    find_hero,
    find_nav_grid,
    hero_center,
    hero_fits_at,
    hero_mouse_turn,
    hero_radius,
    hero_run_speed,
    hero_walk_speed,
} from "../03_helpers/first_person/first_person";
import { sim_config } from "../../sim_config";

// Longest real-time gap one frame may cover (tab switch, hitch), so she never jumps through a wall.
const max_step_seconds = 0.05;

// Runs once per drawn frame, on real time, so her walk and her look stay smooth at any sim speed.
// The mouse turns her at any time; WASD walks her only while the sim runs, so a paused world stays still.
export function create_first_person_walk_system(): system_type {
    let last_time_ms: number | null = null;
    return {
        update(manager) {
            const now_ms = performance.now();
            const elapsed_seconds = last_time_ms === null ? 0 : Math.min(max_step_seconds, (now_ms - last_time_ms) / 1000);
            last_time_ms = now_ms;

            const hero = find_hero(manager);
            const fp = hero?.components.first_person;
            const input = manager.query(["keyboard_input"])[0]?.components.keyboard_input;
            if (!hero || !fp?.active || !input) return;

            fp.yaw += input.mouse_delta.x * hero_mouse_turn;
            input.mouse_delta.x = 0;
            input.mouse_delta.y = 0;

            if (sim_config.sim_paused) return;
            const held = input.held;
            const ahead = (held.has("KeyW") ? 1 : 0) - (held.has("KeyS") ? 1 : 0);
            const aside = (held.has("KeyD") ? 1 : 0) - (held.has("KeyA") ? 1 : 0);
            if (ahead === 0 && aside === 0) return;

            const running = held.has("ShiftLeft") || held.has("ShiftRight");
            const speed = running ? hero_run_speed : hero_walk_speed;
            // Forward is where she faces; right is a quarter turn clockwise on the map.
            const forward_x = Math.cos(fp.yaw);
            const forward_y = Math.sin(fp.yaw);
            let move_x = forward_x * ahead - forward_y * aside;
            let move_y = forward_y * ahead + forward_x * aside;
            const length = Math.hypot(move_x, move_y);
            move_x = (move_x / length) * speed * elapsed_seconds;
            move_y = (move_y / length) * speed * elapsed_seconds;

            const grid = find_nav_grid(manager);
            const at = hero_center(hero);
            const radius = hero_radius(hero);
            // Each axis is tried on its own, so walking into a wall at an angle slides along it.
            let x = at.x;
            let y = at.y;
            if (!grid || hero_fits_at(grid, x + move_x, y, radius)) x += move_x;
            if (!grid || hero_fits_at(grid, x, y + move_y, radius)) y += move_y;
            const loc = hero.components.location!;
            loc.x.set(x - radius);
            loc.y.set(y - radius);
        },
    };
}
