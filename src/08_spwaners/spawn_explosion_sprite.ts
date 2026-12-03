import { pipe } from "remeda";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import { with_location } from "../04_builders/with_location";
import { with_representation } from "../04_builders/with_representation";
import { with_sprite_animator } from "../04_builders/with_sprite_animator";

export type explosion_sprite_clip_type = "burst_small" | "burst_mid" | "burst_large";

export type spawn_explosion_sprite_opts_type = {
    x: number;
    y: number;
    rng?: rng_definition;
    /** Defaults to a random small/mid/large clip. */
    clip?: explosion_sprite_clip_type;
    width?: number;
    height?: number;
};

const clips: explosion_sprite_clip_type[] = ["burst_small", "burst_mid", "burst_large"];

const clip_size: Record<explosion_sprite_clip_type, { width: number; height: number }> = {
    burst_small: { width: 72, height: 56 },
    burst_mid: { width: 80, height: 56 },
    burst_large: { width: 120, height: 120 },
};

/** One-shot explosion animation from sprite_01 EFFECTS frames (world space). */
export function spawn_explosion_sprite(manager: entity_manager_definition, opts: spawn_explosion_sprite_opts_type) {
    const clip = opts.clip ?? (opts.rng ? clips[opts.rng.generate_int(0, clips.length - 1)] : "burst_small");
    const size = clip_size[clip];
    const width = opts.width ?? size.width;
    const height = opts.height ?? size.height;

    return pipe(
        manager.spawn(),
        with_location(opts.x, opts.y, 0),
        with_representation(
            {
                kind: "spriteSheet",
                sheet_id: "sprite_01_explosions",
                frame_index: 0,
                width,
                height,
                anchor: "center",
            },
            { x: opts.x, y: opts.y, space: "world" },
        ),
        with_sprite_animator({
            sheet_id: "sprite_01_explosions",
            animation: clip,
            destroy_when_done: true,
        }),
    );
}
