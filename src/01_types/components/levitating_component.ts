/**
 * Ellipse / bob hover applied to representation from location.
 * - radius_x = 0 => pure vertical motion
 * - angle in radians; period_ticks ≈ full-cycle duration
 * - soft Y slowdown near top/bottom (never a hard stop)
 */
export type levitating_component_type = {
    radius_x: number;
    radius_y: number;
    period_ticks: number;
    /** Radians along the parametric path. */
    angle: number;
    /**
     * How much to ease at Y extremes (0..~0.85).
     * 0 = constant speed; 0.28 default; higher = stronger dip at ends.
     */
    edge_slowdown?: number;
};
