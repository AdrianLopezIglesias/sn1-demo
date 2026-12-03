export type fx_shockwave_component_type = {
    size_min: number;
    size_max: number;
    /** Rim stroke width at start. */
    min_thickness: number;
    /** Rim stroke width at end. */
    max_thickness: number;
    /** Fill opacity scale 0..1 at start (before transparency). */
    fill_strength: number;
    /** 0 = opaque, 1 = fully transparent */
    min_transparency: number;
    max_transparency: number;
    colors: [string, string, string];
    duration_ticks: number;
    created_at_tick: number;
};
