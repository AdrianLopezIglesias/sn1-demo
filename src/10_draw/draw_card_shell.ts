export const card_corner_r = 12;

export type draw_card_shell_opts_type = {
    fill?: string;
    stroke?: string;
    lineWidth?: number;
    radius?: number;
    accent?: string;
};

export function card_round_path(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = card_corner_r): void {
    const rad = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
}

export function draw_card_shell(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    opts: draw_card_shell_opts_type = {},
): void {
    const r = opts.radius ?? card_corner_r;
    card_round_path(ctx, x, y, w, h, r);
    ctx.fillStyle = opts.fill ?? "#16120e";
    ctx.fill();
    ctx.strokeStyle = opts.stroke ?? opts.accent ?? "#c8b89a";
    ctx.lineWidth = opts.lineWidth ?? 3;
    ctx.stroke();
    if (opts.accent) {
        ctx.save();
        card_round_path(ctx, x, y, w, h, r);
        ctx.clip();
        ctx.fillStyle = opts.accent;
        ctx.fillRect(x, y, w, 10);
        ctx.restore();
    }
}

export function clip_card(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = card_corner_r): void {
    card_round_path(ctx, x, y, w, h, r);
    ctx.clip();
}

export function draw_card_button(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    ready = true,
): void {
    ctx.fillStyle = ready ? "#e8e0c8" : "#46423c";
    ctx.strokeStyle = ready ? "#281810" : "#201814";
    ctx.lineWidth = 1.5;
    card_round_path(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? "#1a1410" : "#9a9690";
    ctx.font = "700 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, x + w / 2, y + h / 2);
}
