export type unit_type_config_type = {
    hp: number;
    damage: number;
    attack_range: number;
    attack_cooldown: number;
    collision_radius: number;
    sight_range: number;
    speed: number;
};

export type rts_scene_config_type = {
    num_players: number;
    units_per_base: number;
    max_army_size: number;
    initial_individuals: number;
    isovist: {
        cell_size: number;
        ray_count: number;
        threshold_1: number;
        threshold_2: number;
        threshold_3: number;
    };
    navmesh_cell_size: number;
    navmesh_min_depth: number;
    navmesh_merge_multiplier: number;
    map_width: number;
    map_height: number;
    chunk_size: number;
    recent_memory_ticks: number;
    max_roam_dist: number;
    flee_weight: number;
    map_gen: {
        hex_radius: number;
        region_radius: number;
        obstacle_pairs: number;
        obstacle_min: number;
        obstacle_max: number;
        center_spot_range: number;
        outer_spot_range: number;
        main_base_range: number;
        bases_per_team: number;
        units_per_team: number;
        neutral_base_pairs: number;
        spawn_interval_ticks: number;
    };
    unit_types: {
        basic: unit_type_config_type;
        civilian: unit_type_config_type;
        soldier: unit_type_config_type;
        tank: unit_type_config_type;
        healer: unit_type_config_type;
    };
};

export const rts_scene_config: rts_scene_config_type = {
    num_players: 6,
    units_per_base: 3,
    max_army_size: 80,
    initial_individuals: 10000,
    isovist: {
        cell_size: 20,
        ray_count: 360,
        threshold_1: 1500,
        threshold_2: 3000,
        threshold_3: 5000,
    },
    navmesh_cell_size: 20,
    navmesh_min_depth: 3,
    navmesh_merge_multiplier: 2,
    map_width: 3500,
    map_height: 3500,
    chunk_size: 100,
    recent_memory_ticks: 3600,
    max_roam_dist: 100,
    flee_weight: 2,
    map_gen: {
        hex_radius: 1500,
        region_radius: 500,
        obstacle_pairs: 90,
        obstacle_min: 10,
        obstacle_max: 50,
        center_spot_range: 55,
        outer_spot_range: 50,
        main_base_range: 50,
        bases_per_team: 1,
        units_per_team: 3,
        neutral_base_pairs: 3,
        spawn_interval_ticks: 15000,
    },
    unit_types: {
        basic: {
            hp: 100,
            damage: 28,
            attack_range: 220,
            attack_cooldown: 60,
            collision_radius: 5,
            sight_range: 350,
            speed: 1.5,
        },
        civilian: {
            hp: 80,
            damage: 0,
            attack_range: 0,
            attack_cooldown: 60,
            collision_radius: 5,
            sight_range: 300,
            // 30% slower than the old 0.9.
            speed: 0.90,
        },
        soldier: {
            hp: 100,
            damage: 28,
            attack_range: 220,
            attack_cooldown: 60,
            collision_radius: 5,
            sight_range: 350,
            speed: 1.5,
        },
        tank: {
            hp: 400,
            damage: 160,
            attack_range: 360,
            attack_cooldown: 90,
            collision_radius: 12,
            sight_range: 420,
            speed: 0.6,
        },
        healer: {
            hp: 32,
            damage: -2,
            attack_range: 36,
            attack_cooldown: 120,
            collision_radius: 5,
            sight_range: 260,
            speed: 0.85,
        },
    },
};
