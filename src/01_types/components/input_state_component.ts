// src/01_types/components/input_state_component_type.ts
export type input_state_component_type = {
    held: Set<string>;
    pressed: Set<string>;
    released: Set<string>;
    mouse: { x: number; y: number };
    world_mouse: { x: number; y: number };
    wheel_delta: number;
    /** How far the mouse moved while the pointer is locked for first-person looking. The look system empties it. */
    mouse_delta: { x: number; y: number };
    /** True while the cursor is locked to the canvas: the mouse turns the hero's head instead of pointing. */
    pointer_locked: boolean;
};
