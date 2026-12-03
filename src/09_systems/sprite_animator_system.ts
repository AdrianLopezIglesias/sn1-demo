import type { system_type } from "../02_engine/tick_engine";
import { get_sprite_sheet } from "../12_assets/sprite_catalog";
import { enqueue_immediate_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";

const ticks_per_second = 60;

/**
 * Advances sprite sheet animations and writes frame_index onto representation.
 * Optionally destroys the entity when a one-shot clip ends.
 */
function enqueue_immediate_destroy(id: number, manager: Parameters<system_type["update"]>[0]): void {
    const queue = get_command_queue(manager);
    if (!queue) return;
    enqueue_immediate_command(queue, {
        action: "destroy_entity",
        payload: { id },
    });
}

export const sprite_animator_system: system_type = {
    update(manager, _rng, _tick, elapsed = 1) {
        for (const e of manager.query(["sprite_animator", "representation"])) {
            const anim = e.components.sprite_animator!;
            const rep = e.components.representation!;
            if (!anim.playing) {
                if (anim.destroy_when_done) enqueue_immediate_destroy(e.id, manager);
                continue;
            }

            const sheet = get_sprite_sheet(anim.sheet_id);
            if (!sheet) {
                if (anim.destroy_when_done) enqueue_immediate_destroy(e.id, manager);
                continue;
            }

            const clip = sheet.animations[anim.animation];
            if (!clip || clip.frames.length === 0) continue;

            const ticks_per_frame = Math.max(1, Math.round(ticks_per_second / Math.max(clip.fps, 0.01)));
            anim.elapsed_ticks += elapsed;

            // Visual system: may receive many ticks at once, so advance as many frames as they cover.
            while (anim.playing && anim.elapsed_ticks >= ticks_per_frame) {
                anim.elapsed_ticks -= ticks_per_frame;
                const loop = clip.loop !== false;
                if (anim.anim_frame + 1 >= clip.frames.length) {
                    anim.anim_frame = loop ? 0 : clip.frames.length - 1;
                    if (!loop) {
                        anim.playing = false;
                        if (anim.destroy_when_done) {
                            enqueue_immediate_destroy(e.id, manager);
                        }
                    }
                } else {
                    anim.anim_frame += 1;
                }
            }

            const frame_index = clip.frames[anim.anim_frame] ?? 0;
            const drawable = rep.drawable;

            if (drawable.kind === "spriteSheet") {
                drawable.frame_index = frame_index;
                drawable.sheet_id = anim.sheet_id;
            } else {
                rep.drawable = {
                    kind: "spriteSheet",
                    sheet_id: anim.sheet_id,
                    frame_index,
                    width: drawable.kind === "sprite" ? drawable.width : 64,
                    height: drawable.kind === "sprite" ? drawable.height : 64,
                    anchor: drawable.kind === "sprite" ? drawable.anchor : "center",
                };
            }
        }
    },
};
