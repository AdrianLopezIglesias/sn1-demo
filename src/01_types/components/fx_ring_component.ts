export type fx_ring_component_type = {
    size_min: number;
    size_max: number;
    min_thickness: number;
    max_thickness: number;
    /** 0 = opaque, 1 = fully transparent */
    min_transparency: number;
    /** 0 = opaque, 1 = fully transparent */
    max_transparency: number;
    colors: [string, string, string];
    duration_ticks: number;
    created_at_tick: number;
};
