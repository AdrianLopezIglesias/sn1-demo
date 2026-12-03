import type { entity_type } from "../01_types/entity";
import type { representation_drawable_type } from "../01_types/components/representation_component";

export type with_representation_opts_type = {
    x?: number;
    y?: number;
    alpha?: number;
    space?: "world" | "screen";
};

export const with_representation =
    (drawable: representation_drawable_type, x_or_opts: number | with_representation_opts_type = 0, y: number = 0, alpha: number = 1) =>
    (e: entity_type): entity_type => {
        const opts: with_representation_opts_type = typeof x_or_opts === "number" ? { x: x_or_opts, y, alpha } : x_or_opts;

        e.components.representation = {
            x: opts.x ?? 0,
            y: opts.y ?? 0,
            drawable,
            alpha: opts.alpha ?? 1,
            space: opts.space ?? "screen",
        };
        return e;
    };
