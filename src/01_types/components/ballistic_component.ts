export type ballistic_component_type = {
    target_x: number;
    target_y: number;
    start_x: number;
    start_y: number;
    spawn_tick: number;
    impact_tick: number;
    /** Outer ring radius (preview / max blast) */
    radius: number;
    /** Peak (core) damage — rings applied at impact from config */
    damage: number;
    source_team_id: string;
    last_trail_tick: number;
};
