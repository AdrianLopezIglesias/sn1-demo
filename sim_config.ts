import { generic_config } from "./src/07_data/sim_config/generic_config";
import { rts_scene_config } from "./src/07_data/sim_config/rts_scene_config";
import { rts2_scene_config } from "./src/07_data/sim_config/rts2_scene_config";
import { attention_scene_config } from "./src/07_data/sim_config/attention_scene_config";
import { scene_configs } from "./src/07_data/sim_config/scene_configs";

export { generic_config } from "./src/07_data/sim_config/generic_config";
export { scene_configs } from "./src/07_data/sim_config/scene_configs";
export type { generic_config_type, game_mode_id_type } from "./src/07_data/sim_config/generic_config";
export type { rts_scene_config_type } from "./src/07_data/sim_config/rts_scene_config";
export type { rts2_scene_config_type } from "./src/07_data/sim_config/rts2_scene_config";
export type { attention_scene_config_type } from "./src/07_data/sim_config/attention_scene_config";
export type { scene_config_map_type } from "./src/07_data/sim_config/scene_configs";

export const sim_config = {
    ...generic_config,
    ...rts_scene_config,
    rts2: rts2_scene_config,
    attention: attention_scene_config,
    generic: generic_config,
    scenes: scene_configs,
};

export function apply_attention_map_size() {
    if (!sim_config.attention.enabled) return;
    const a = sim_config.attention;
    sim_config.map_width = a.map_width;
    sim_config.map_height = a.map_height;
    sim_config.num_players = 2;
    sim_config.sim_speed = 16;
    sim_config.units_per_base = a.ally_units_per_base;
    sim_config.navmesh_cell_size = 16;
    sim_config.navmesh_min_depth = 2;

    sim_config.unit_types.basic.hp = 140;
    sim_config.unit_types.basic.damage = 8;
    sim_config.unit_types.basic.attack_cooldown = 110;
    sim_config.unit_types.basic.attack_range = 150;
    sim_config.unit_types.basic.speed = 0.75;
    sim_config.unit_types.basic.sight_range = 300;

    sim_config.unit_types.tank.hp = 600;
    sim_config.unit_types.tank.damage = 24;
    sim_config.unit_types.tank.attack_cooldown = 140;
    sim_config.unit_types.tank.attack_range = 80;
    sim_config.unit_types.tank.speed = 0.4;
    sim_config.unit_types.tank.sight_range = 260;

    sim_config.unit_types.healer.hp = 40;
    sim_config.unit_types.healer.damage = -1.5;
    sim_config.unit_types.healer.attack_cooldown = 150;
    sim_config.unit_types.healer.attack_range = 38;
    sim_config.unit_types.healer.speed = 0.7;
    sim_config.unit_types.healer.sight_range = 220;
}

export function ballistic_outer_radius(): number {
    const rings = sim_config.attention.ballistic.rings;
    return rings.length ? rings[rings.length - 1].radius : 70;
}

export function ballistic_damage_at(dist: number): number {
    const rings = sim_config.attention.ballistic.rings;
    for (const ring of rings) {
        if (dist <= ring.radius) return ring.damage;
    }
    return 0;
}

(window as any).sim_config = sim_config;
