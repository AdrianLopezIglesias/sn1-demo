import type { entity_type } from "../01_types/entity";

export type with_sprite_animator_opts_type = {
    sheet_id: string;
    animation?: string;
    playing?: boolean;
    destroy_when_done?: boolean;
};

export const with_sprite_animator =
    (opts: with_sprite_animator_opts_type) =>
    (e: entity_type): entity_type => {
        e.components.sprite_animator = {
            sheet_id: opts.sheet_id,
            animation: opts.animation ?? "idle",
            anim_frame: 0,
            elapsed_ticks: 0,
            playing: opts.playing ?? true,
            destroy_when_done: opts.destroy_when_done ?? false,
        };
        return e;
    };
