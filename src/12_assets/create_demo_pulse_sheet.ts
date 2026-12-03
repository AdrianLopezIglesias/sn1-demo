import { register_ready_image } from "./asset_registry";
import { make_processor_canvas } from "../10_draw/processor_canvas";

/** Builds a 4-frame horizontal strip (32x32 each) for animator demos. */
export function create_demo_pulse_sheet(): void {
    const frame_w = 32;
    const frame_h = 32;
    const frames = 4;
    const { canvas, ctx } = make_processor_canvas(frame_w * frames, frame_h);
    if (!ctx) return;

    const colors = ["#ffe566", "#ffcc33", "#ff9933", "#ff6622"];
    for (let i = 0; i < frames; i++) {
        const cx = i * frame_w + frame_w / 2;
        const cy = frame_h / 2;
        const radius = 6 + i * 3;

        ctx.beginPath();
        ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 200, 80, 0.25)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fillStyle = colors[i];
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
    }

    register_ready_image("demo_pulse", canvas);
}
