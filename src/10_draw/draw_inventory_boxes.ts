import { sim_config } from "../../sim_config";

export function inventory_box_slots(capacity: number, per?: number, max_slots?: number): number {
    const inv = sim_config.rts2.inventory;
    const step = Math.max(1, per ?? inv.units_per_box);
    const cap = max_slots ?? inv.cols * inv.rows;
    return Math.max(1, Math.min(cap, Math.ceil(Math.max(0, capacity) / step)));
}

export function inventory_box_filled(held: number, slots: number, per?: number): number {
    const step = Math.max(1, per ?? sim_config.rts2.inventory.units_per_box);
    return Math.min(slots, Math.ceil(Math.max(0, held) / step));
}

export function draw_inventory_boxes(
    ctx: CanvasRenderingContext2D,
    opts: {
        x: number;
        y: number;
        held: number;
        capacity: number;
        fill: string;
        box_w: number;
        box_h: number;
        gap: number;
        align?: "left" | "center";
        icon?: CanvasImageSource | null;
        per?: number;
        cols?: number;
        max_slots?: number;
    },
): number {
    const cols_max = Math.max(1, opts.cols ?? sim_config.rts2.inventory.cols);
    const slots = inventory_box_slots(opts.capacity, opts.per, opts.max_slots);
    const filled = inventory_box_filled(opts.held, slots, opts.per);
    const cols = Math.min(cols_max, slots);
    const rows = Math.ceil(slots / cols);
    for (let i = 0; i < slots; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const row_count = Math.min(cols, slots - row * cols);
        const row_w = row_count * opts.box_w + (row_count - 1) * opts.gap;
        const left = opts.align === "center" ? opts.x - row_w / 2 : opts.x;
        const x = left + col * (opts.box_w + opts.gap);
        const y = opts.y + row * (opts.box_h + opts.gap);
        ctx.fillStyle = i < filled ? opts.fill : "rgba(20,16,12,0.5)";
        ctx.fillRect(x, y, opts.box_w, opts.box_h);
        ctx.strokeStyle = "#1a1410";
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, opts.box_w, opts.box_h);
        if (i < filled && opts.icon) {
            const pad = Math.max(1, Math.round(opts.box_w * 0.12));
            ctx.drawImage(opts.icon, x + pad, y + pad, opts.box_w - pad * 2, opts.box_h - pad * 2);
        }
    }
    return rows * opts.box_h + (rows - 1) * opts.gap;
}
