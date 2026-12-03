export type sprite_animator_component_type = {
    sheet_id: string;
    animation: string;
    /** Index into the animation.frames list (not the sheet frame id). */
    anim_frame: number;
    elapsed_ticks: number;
    playing: boolean;
    /** When true, entity is destroyed after a non-looping clip finishes. */
    destroy_when_done: boolean;
};
