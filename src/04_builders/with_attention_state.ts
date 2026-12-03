import type { entity_type } from "../01_types/entity";
import { sim_config } from "../../sim_config";

export const with_attention_state =
    (session_start_tick: number = 0) =>
    (e: entity_type): entity_type => {
        const cfg = sim_config.attention;
        e.components.attention_state = {
            hope: cfg.hope,
            max_hope: cfg.hope,
            score: 0,
            crises_handled: 0,
            wastes: 0,
            mend_windows: [],
            windowed_entity_ids: new Set(),
            feedback: null,
            last_wave_tick: 0,
            last_survival_score_tick: 0,
            session_start_tick,
            pressure: cfg.base_pressure,
            rally_marker: null,
            particles: [],
            shockwaves: [],
        };
        return e;
    };
