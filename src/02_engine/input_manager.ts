import type { input_state_component_type } from "../01_types/components/input_state_component";

export class input_manager_definition {
    private handle_key_down = this.on_key_down.bind(this);
    private handle_key_up = this.on_key_up.bind(this);
    private handle_mouse_down = this.on_mouse_down.bind(this);
    private handle_mouse_up = this.on_mouse_up.bind(this);
    private handle_mouse_move = this.on_mouse_move.bind(this);
    private handle_blur = this.on_blur.bind(this);
    private handle_context_menu = this.on_context_menu.bind(this);
    private handle_wheel = this.on_wheel.bind(this);
    private handle_pointer_lock_change = this.on_pointer_lock_change.bind(this);

    constructor(
        private state: input_state_component_type,
        private canvas: HTMLCanvasElement,
    ) {
        this.bind_events();
    }

    public bind_events() {
        window.addEventListener("keydown", this.handle_key_down);
        window.addEventListener("keyup", this.handle_key_up);
        this.canvas.addEventListener("mousedown", this.handle_mouse_down);
        window.addEventListener("mouseup", this.handle_mouse_up);
        window.addEventListener("mousemove", this.handle_mouse_move);
        window.addEventListener("blur", this.handle_blur);
        this.canvas.addEventListener("contextmenu", this.handle_context_menu);
        this.canvas.addEventListener("wheel", this.handle_wheel, { passive: false });
        // The headless sim runs with a stand-in document that has no events.
        if (typeof document?.addEventListener === "function") {
            document.addEventListener("pointerlockchange", this.handle_pointer_lock_change);
        }
    }

    public unbind_events() {
        window.removeEventListener("keydown", this.handle_key_down);
        window.removeEventListener("keyup", this.handle_key_up);
        this.canvas.removeEventListener("mousedown", this.handle_mouse_down);
        window.removeEventListener("mouseup", this.handle_mouse_up);
        window.removeEventListener("mousemove", this.handle_mouse_move);
        window.removeEventListener("blur", this.handle_blur);
        this.canvas.removeEventListener("contextmenu", this.handle_context_menu);
        this.canvas.removeEventListener("wheel", this.handle_wheel);
        if (typeof document?.removeEventListener === "function") {
            document.removeEventListener("pointerlockchange", this.handle_pointer_lock_change);
        }
    }

    // The browser locks or frees the cursor (a first-person click, or Esc). Held mouse buttons are let go,
    // because a button pressed under one name is released under the other.
    private on_pointer_lock_change() {
        this.state.pointer_locked = document.pointerLockElement === this.canvas;
        this.state.mouse_delta.x = 0;
        this.state.mouse_delta.y = 0;
        for (const key of [...this.state.held]) {
            if (key.startsWith("Mouse") || key.startsWith("LookMouse")) this.state.held.delete(key);
        }
    }

    // While the cursor is locked, buttons are named LookMouse0, LookMouse1…, so the map and the dock never take
    // a first-person click as a click on whatever sat under the frozen cursor.
    private button_key(e: MouseEvent): string {
        return this.state.pointer_locked ? `LookMouse${e.button}` : `Mouse${e.button}`;
    }

    private on_wheel(e: WheelEvent) {
        e.preventDefault();
        if (this.state.pointer_locked) return;
        this.state.wheel_delta += e.deltaY;
    }

    private update_mouse_pos(e: MouseEvent) {
        const rect = this.canvas.getBoundingClientRect();
        const scale_x = this.canvas.width / rect.width;
        const scale_y = this.canvas.height / rect.height;

        this.state.mouse.x = (e.clientX - rect.left) * scale_x;
        this.state.mouse.y = (e.clientY - rect.top) * scale_y;
    }

    private on_context_menu(e: MouseEvent) {
        e.preventDefault();
    }

    private on_key_down(e: KeyboardEvent) {
        if (e.repeat) return;
        if (["ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();

        this.state.pressed.add(e.code);
        this.state.held.add(e.code);
    }

    private on_key_up(e: KeyboardEvent) {
        this.state.released.add(e.code);
        this.state.held.delete(e.code);
    }

    private on_mouse_down(e: MouseEvent) {
        if (!this.state.pointer_locked) this.update_mouse_pos(e);
        const key = this.button_key(e);
        this.state.pressed.add(key);
        this.state.held.add(key);
    }

    private on_mouse_up(e: MouseEvent) {
        const key = this.button_key(e);
        this.state.released.add(key);
        this.state.held.delete(key);
    }

    private on_mouse_move(e: MouseEvent) {
        if (this.state.pointer_locked) {
            this.state.mouse_delta.x += e.movementX;
            this.state.mouse_delta.y += e.movementY;
            return;
        }
        this.update_mouse_pos(e);
    }

    private on_blur() {
        this.state.held.clear();
        this.state.pressed.clear();
        this.state.released.clear();
    }
}
