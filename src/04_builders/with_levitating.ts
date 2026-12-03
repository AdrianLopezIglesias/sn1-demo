import type { entity_type } from "../01_types/entity";

export type with_levitating_opts_type = {
    radius_x?: number;
    radius_y?: number;
    period_ticks?: number;
    /** Start angle in radians. Prefer this over phase01. */
    angle?: number;
    /** Start position as 0..1 of a lap (converted to angle). */
    phase01?: number;
    /**
     * Soft ease at Y extremes (0 = flat, ~0.28 default).
     * Does not go to zero speed at the ends.
     */
    edge_slowdown?: number;
};

export const with_levitating =
    (opts: with_levitating_opts_type = {}) =>
    (e: entity_type): entity_type => {
        const angle = opts.angle ?? (opts.phase01 !== undefined ? opts.phase01 * Math.PI * 2 : 0);

        e.components.levitating = {
            radius_x: opts.radius_x ?? 0,
            radius_y: opts.radius_y ?? 16,
            period_ticks: Math.max(1, opts.period_ticks ?? 90),
            angle,
            edge_slowdown: opts.edge_slowdown,
        };
        return e;
    };
