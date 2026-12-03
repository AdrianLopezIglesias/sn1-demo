export type attention_scene_config_type = {
    enabled: boolean;
    infinite: boolean;
    map_width: number;
    map_height: number;
    ally_count: number;
    enemy_count: number;
    ally_units_per_base: number;
    ally_max_units: number;
    max_enemies: number;
    enemy_base_spawn_interval: number;
    ally_base_spawn_interval: number;
    neutral_capture_range: number;
    home_capture_range: number;
    base_pressure: number;
    oscillation_amplitude: number;
    oscillation_period_ticks: number;
    oscillation_noise: number;
    wave_interval_base_ticks: number;
    wave_size_base: number;
    surround_spawn_chance: number;
    surround_radius: number;
    enemy_damage_mult: number;
    ally_damage_mult: number;
    healer_heal_mult: number;
    hope: number;
    hope_regen_per_sec: number;
    hope_regen_enemy_threshold: number;
    waste_multiplier: number;
    ballistic: {
        cooldown_ticks: number;
        travel_ticks: number;
        rings: { radius: number; damage: number }[];
        min_hits_for_success: number;
        particle_count: number;
        trail_every_ticks: number;
    };
    waste_hope: number;
    ally_death_hope: number;
    success_hope: number;
    survival_score_interval_ticks: number;
};

export const attention_scene_config: attention_scene_config_type = {
    enabled: false,
    infinite: true,
    map_width: 1180,
    map_height: 800,
    ally_count: 5,
    enemy_count: 5,
    ally_units_per_base: 4,
    ally_max_units: 18,
    max_enemies: 36,
    enemy_base_spawn_interval: 33 * 60,
    ally_base_spawn_interval: 42 * 60,
    neutral_capture_range: 58,
    home_capture_range: 68,
    base_pressure: 0.8,
    oscillation_amplitude: 0.2,
    oscillation_period_ticks: 55 * 60,
    oscillation_noise: 0.1,
    wave_interval_base_ticks: 18 * 60,
    wave_size_base: 2,
    surround_spawn_chance: 0.3,
    surround_radius: 90,
    enemy_damage_mult: 1.15,
    ally_damage_mult: 1.0,
    healer_heal_mult: 0.45,
    hope: 100,
    hope_regen_per_sec: 1.8,
    hope_regen_enemy_threshold: 12,
    waste_multiplier: 20,
    ballistic: {
        cooldown_ticks: 36 * 60,
        travel_ticks: 66,
        rings: [
            { radius: 26, damage: 180 },
            { radius: 52, damage: 105 },
            { radius: 88, damage: 45 },
        ],
        min_hits_for_success: 2,
        particle_count: 48,
        trail_every_ticks: 3,
    },
    waste_hope: 8,
    ally_death_hope: 10,
    success_hope: 2,
    survival_score_interval_ticks: 10 * 60,
};
