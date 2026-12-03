export type fx_thunder_component_type = {
    start_x: number;
    start_y: number;
    end_x: number;
    end_y: number;
    created_at_tick: number;
    /** null while the click is still held (bolt stays alive). */
    released_at_tick: number | null;
    /** How long the bolt lingers after release. */
    linger_ticks: number;
    seed: number;
    segment_count: number;
    jitter: number;
    width: number;
    /** 0 = opaque, 1 = fully transparent */
    min_transparency: number;
    max_transparency: number;
    colors: [string, string, string];
    /** If set, end point tracks this entity's location each draw. */
    follow_entity_id?: number;
};
