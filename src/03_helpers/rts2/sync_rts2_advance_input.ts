import type { dock_rect_type } from "./rts2_dock_layout";
import { start_fast_forward_cycles } from "../sim/fast_forward";

let advance_input: HTMLInputElement | null = null;

function ensure_input(): HTMLInputElement {
    if (advance_input && advance_input.isConnected) return advance_input;
    const input = document.createElement("input");
    input.type = "number";
    input.min = "1";
    input.step = "1";
    input.value = "24";
    input.placeholder = "cycles";
    input.autocomplete = "off";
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
        start_fast_forward_cycles(rts2_advance_input_cycles());
    });
    input.addEventListener("keyup", (event) => event.stopPropagation());
    input.addEventListener("keypress", (event) => event.stopPropagation());
    document.body.appendChild(input);
    advance_input = input;
    return input;
}

export function sync_rts2_advance_input(canvas: HTMLCanvasElement, field: dock_rect_type, visible: boolean): void {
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

export function rts2_advance_input_cycles(): number {
    const n = Number(advance_input?.value ?? 0);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.floor(n));
}

export function hide_rts2_advance_input(): void {
    if (advance_input) advance_input.style.display = "none";
}
