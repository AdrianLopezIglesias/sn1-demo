import { pipe } from "remeda";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { team_id_type } from "../../01_types/components/team_component";
import { sim_config } from "../../../sim_config";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { with_location } from "../../04_builders/with_location";
import { with_size } from "../../04_builders/with_size";
import { with_terrain } from "../../04_builders/with_terrain";
import { with_area_collision } from "../../04_builders/with_collision";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_spawner } from "../../04_builders/with_spawner";

const slot_distributions: Record<number, number[]> = {
    2: [0, 3],
    3: [0, 2, 4],
    4: [0, 1, 3, 4],
    5: [0, 1, 2, 3, 4],
    6: [0, 1, 2, 3, 4, 5],
};

export function generate_map(manager: entity_manager_definition, rng: rng_definition, active_teams: team_id_type[]) {
    const cx = sim_config.map_width / 2;
    const cy = sim_config.map_height / 2;
    const hex_radius = sim_config.map_gen.hex_radius;

    const num_players = active_teams.length;
    const slots_to_use = slot_distributions[num_players] || slot_distributions[2];

    const slot_assignments = new Map<number, team_id_type>();
    for (let i = 0; i < slots_to_use.length; i++) {
        slot_assignments.set(slots_to_use[i], active_teams[i]);
    }

    generate_center_region(manager, cx, cy);

    for (let i = 0; i < 6; i++) {
        const angle = i * (Math.PI / 3);
        const hex_x = cx + hex_radius * Math.cos(angle);
        const hex_y = cy + hex_radius * Math.sin(angle);
        const team = slot_assignments.get(i) || null;

        generate_outer_region(manager, rng, hex_x, hex_y, team, angle);
    }

    generate_fillers(manager, rng, cx, cy, hex_radius);
}

function generate_center_region(manager: entity_manager_definition, cx: number, cy: number) {
    const config = sim_config.map_gen;

    // Main central base explicitly spawns "tank"
    spawn_base(manager, cx, cy, null, config.main_base_range, "tank");

    // 6 surrounding bases pushed out to radius 300 (default "basic")
    for (let i = 0; i < 6; i++) {
        const angle = i * (Math.PI / 3);
        const bx = cx + 300 * Math.cos(angle);
        const by = cy + 300 * Math.sin(angle);
        spawn_base(manager, bx, by, null, config.center_spot_range);
    }

    // Inner ring of obstacles
    for (let i = 0; i < 6; i++) {
        const angle = i * (Math.PI / 3) + Math.PI / 6;
        const ox = cx + 160 * Math.cos(angle);
        const oy = cy + 160 * Math.sin(angle);
        spawn_obstacle(manager, ox - 40, oy - 40, 80, 80);
    }

    // Outer ring of obstacles
    for (let i = 0; i < 12; i++) {
        const angle = i * (Math.PI / 6);
        const ox = cx + 400 * Math.cos(angle);
        const oy = cy + 400 * Math.sin(angle);
        spawn_obstacle(manager, ox - 50, oy - 50, 100, 100);
    }
}

function generate_outer_region(
    manager: entity_manager_definition,
    rng: rng_definition,
    rx: number,
    ry: number,
    team: team_id_type | null,
    global_angle: number,
) {
    const config = sim_config.map_gen;

    // Center base of the outer hex explicitly spawns "tank"
    spawn_base(manager, rx, ry, team, config.main_base_range, "tank");

    // 4 secondary bases pushed out to radius 280 (default "basic")
    for (let i = 0; i < 4; i++) {
        const local_angle = (i * Math.PI) / 2 + global_angle + Math.PI / 4;
        const bx = rx + 280 * Math.cos(local_angle);
        const by = ry + 280 * Math.sin(local_angle);
        spawn_base(manager, bx, by, team, config.outer_spot_range);
    }

    // 12 staggered obstacles filling the 450px region space
    for (let i = 0; i < 12; i++) {
        const local_angle = (i * Math.PI) / 6 + global_angle;
        const dist = i % 3 === 0 ? 150 : i % 3 === 1 ? 250 : 380;

        const ox = rx + dist * Math.cos(local_angle);
        const oy = ry + dist * Math.sin(local_angle);

        const w = rng.generate_int(config.obstacle_min, config.obstacle_max);
        const h = rng.generate_int(config.obstacle_min, config.obstacle_max);
        spawn_obstacle(manager, ox - w / 2, oy - h / 2, w, h);
    }

    if (team) {
        for (let i = 0; i < config.units_per_team; i++) {
            const spawn_x = rx + rng.generate(-80, 80);
            const spawn_y = ry + rng.generate(-80, 80);
            // Spawn standard units as the initial defense wave
            spawn_unit(manager, rng, team, spawn_x, spawn_y, "aggressive", "basic");
        }
    }
}

function generate_fillers(manager: entity_manager_definition, rng: rng_definition, cx: number, cy: number, hex_radius: number) {
    const r_radius = sim_config.map_gen.region_radius;

    const region_centers: { x: number; y: number }[] = [{ x: cx, y: cy }];
    for (let i = 0; i < 6; i++) {
        const angle = i * (Math.PI / 3);
        region_centers.push({
            x: cx + hex_radius * Math.cos(angle),
            y: cy + hex_radius * Math.sin(angle),
        });
    }

    // Fill the empty space between regions with large natural walls
    const filler_attempts = 150;
    for (let i = 0; i < filler_attempts; i++) {
        const x = rng.generate_int(100, sim_config.map_width - 100);
        const y = rng.generate_int(100, sim_config.map_height - 100);

        let is_far = true;
        for (const center of region_centers) {
            const dx = x - center.x;
            const dy = y - center.y;

            // Protect the functional hex areas from filler geometry
            if (Math.sqrt(dx * dx + dy * dy) < r_radius + 60) {
                is_far = false;
                break;
            }
        }

        if (is_far) {
            const w = rng.generate_int(100, 250);
            const h = rng.generate_int(100, 250);
            spawn_obstacle(manager, x - w / 2, y - h / 2, w, h);
        }
    }
}

function spawn_obstacle(manager: entity_manager_definition, x: number, y: number, w: number, h: number) {
    pipe(manager.spawn(), with_location(x, y, 0), with_size(w, h), with_terrain(false), with_area_collision(w, h, true));
}

function spawn_base(
    manager: entity_manager_definition,
    x: number,
    y: number,
    team: team_id_type | null,
    range: number,
    unit_id: string = "basic",
) {
    pipe(manager.spawn(), with_location(x, y, 0), with_controllable(team, range), with_spawner(unit_id, sim_config.map_gen.spawn_interval));
}
