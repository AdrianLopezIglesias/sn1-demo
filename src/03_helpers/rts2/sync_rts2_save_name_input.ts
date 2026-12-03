import type { dock_rect_type } from "./rts2_dock_layout";
import { sanitize_state_id } from "../../16_scenes/scene_state_io";

let save_name_input: HTMLInputElement | null = null;

function ensure_input(): HTMLInputElement {
    if (save_name_input && save_name_input.isConnected) return save_name_input;
    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = "save name";
    input.maxLength = 40;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.style.position = "absolute";
    input.style.zIndex = "20";
    input.style.boxSizing = "border-box";
    input.style.border = "1px solid #6a5a48";
    input.style.background = "#1c1814";
    input.style.color = "#f0e6d4";
    input.style.font = "12px sans-serif";
    input.style.padding = "0 8px";
    input.style.outline = "none";
    input.addEventListener("keydown", (event) => {
        event.stopPropagation();
        if (event.key !== "Enter") return;
        event.preventDefault();
        const name = sanitize_state_id(input.value);
        if (!name) return;
        window.sn1?.save_scene_state(name);
    });
    input.addEventListener("keyup", (event) => event.stopPropagation());
    input.addEventListener("keypress", (event) => event.stopPropagation());
    document.body.appendChild(input);
    save_name_input = input;
    return input;
}

export function sync_rts2_save_name_input(canvas: HTMLCanvasElement, field: dock_rect_type, visible: boolean): void {
    const input = ensure_input();
    if (!visible) {
        input.style.display = "none";
        return;
    }
    const bounds = canvas.getBoundingClientRect();
    const scale_x = bounds.width / Math.max(1, canvas.width);
    const scale_y = bounds.height / Math.max(1, canvas.height);
    input.style.display = "block";
    input.style.left = `${bounds.left + field.x * scale_x}px`;
    input.style.top = `${bounds.top + field.y * scale_y}px`;
    input.style.width = `${field.w * scale_x}px`;
    input.style.height = `${field.h * scale_y}px`;
}

export function rts2_save_name_input_value(): string {
    return save_name_input?.value ?? "";
}

export function hide_rts2_save_name_input(): void {
    if (save_name_input) save_name_input.style.display = "none";
}
