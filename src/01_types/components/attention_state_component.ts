import type { vfx_particle_type, vfx_shockwave_type } from "./vfx_particle";

export type mend_window_type = {
    entity_id: number;
    expires_at: number;
    is_decoy: boolean;
};

export type attention_feedback_type = {
    text: string;
    color: string;
    expires_at: number;
};

export type rally_marker_type = {
    x: number;
    y: number;
    expires_at: number;
};

export type attention_state_component_type = {
    hope: number;
    max_hope: number;
    score: number;
    crises_handled: number;
    wastes: number;
    mend_windows: mend_window_type[];
    /** entityIds that already opened a real window this damage episode */
    windowed_entity_ids: Set<number>;
    feedback: attention_feedback_type | null;
    last_wave_tick: number;
    last_survival_score_tick: number;
    session_start_tick: number;
    /** Live pressure factor (for HUD), updated by crisis_system_definition */
    pressure: number;
    rally_marker: rally_marker_type | null;
    particles: vfx_particle_type[];
    shockwaves: vfx_shockwave_type[];
};
