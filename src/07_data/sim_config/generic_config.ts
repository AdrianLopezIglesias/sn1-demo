import type { scene_id_type } from "../../16_scenes/scene_definition";

export type game_mode_id_type = scene_id_type;

export type generic_config_type = {
    mode: game_mode_id_type;
    seed: number;
    sim_speed: number;
    sim_speed_steps: readonly number[];
    sim_paused: boolean;
    debug_chunk_scores: boolean;
    debug_waypoints: boolean;
    draw_awareness: boolean;
    draw_attack_range: boolean;
    draw_sight_range: boolean;
    // Rings around each selected worker: how far she hears share wishes, and how close counts as meeting.
    draw_share_ranges: boolean;
    debug_isovist: boolean;
    debug_navmesh: boolean;
    debug_danger_heatmap: boolean;
};

export const generic_config: generic_config_type = {
    mode: "rts2",
    seed: 5,

    sim_speed: 1,
    sim_speed_steps: [1, 2, 4, 8, 16, 32, 64],
    sim_paused: false,
    debug_chunk_scores: false,
    debug_waypoints: false,
    draw_awareness: false,
    draw_attack_range: false,
    draw_sight_range: false,
    draw_share_ranges: true,
    debug_isovist: false,
    debug_navmesh: false,
    debug_danger_heatmap: false,
};
