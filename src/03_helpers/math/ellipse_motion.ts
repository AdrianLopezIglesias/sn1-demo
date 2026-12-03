/**
 * How close the current sample is to the Y extremes of the path (0 at middle, 1 at ends).
 * For y = sin(angle) * radius_y, ends are top/bottom of the bob.
 */
export function y_edge_proximity(angle: number, radius_y: number): number {
    if (Math.abs(radius_y) < 1e-8) return 0;
    return Math.min(1, Math.abs(Math.sin(angle)));
}

/**
 * Mild Y-based speed scale: a bit slower near top/bottom, still moving.
 * edge_slowdown 0 = flat speed; 1 = would reach 0 at ends (avoid that).
 * Default ~0.28 => at extremes speed is still ~72% of mid-path speed.
 */
export function y_based_speed_factor(angle: number, radius_y: number, edge_slowdown: number = 0.28): number {
    const edge = y_edge_proximity(angle, radius_y);
    const amount = Math.min(Math.max(edge_slowdown, 0), 0.85);
    // Smooth, gentle dip only near the ends (edge^4 stays high until close to peaks).
    const soft_edge = edge * edge * edge * edge;
    return 1 - amount * soft_edge;
}

/**
 * Advance angle for levitating motion.
 * Base lap rate from period_ticks, scaled by a soft Y-edge slowdown.
 */
export function advance_ellipse_angle(
    angle: number,
    radius_x: number,
    radius_y: number,
    period_ticks: number,
    edge_slowdown: number = 0.28,
): number {
    void radius_x;
    const period = Math.max(1, period_ticks);
    const base_step = (Math.PI * 2) / period;
    const speed_factor = y_based_speed_factor(angle, radius_y, edge_slowdown);
    const next = angle + base_step * speed_factor;
    const two_pi = Math.PI * 2;
    return ((next % two_pi) + two_pi) % two_pi;
}

export function ellipse_offset(angle: number, radius_x: number, radius_y: number): { x: number; y: number } {
    return {
        x: Math.cos(angle) * radius_x,
        y: Math.sin(angle) * radius_y,
    };
}
