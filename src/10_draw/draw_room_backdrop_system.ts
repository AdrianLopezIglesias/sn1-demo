import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { room_theme_id_type } from "../01_types/boardgame/room_theme_types";
import { active_champion_room } from "../03_helpers/boardgame/active_champion_room";
import { get_room_theme } from "../07_data/room_theme_catalog";
import { get_asset_image } from "../12_assets/asset_registry";

const fade_ticks = 24;
const veil = "rgba(10, 8, 7, 0.38)";

function image_size(img: CanvasImageSource): { w: number; h: number } {
    if (img instanceof HTMLImageElement) {
        return { w: img.naturalWidth, h: img.naturalHeight };
    }
    if (img instanceof HTMLCanvasElement) {
        return { w: img.width, h: img.height };
    }
    return { w: 0, h: 0 };
}

function draw_cover(ctx: CanvasRenderingContext2D, img: CanvasImageSource, w: number, h: number, alpha: number): void {
    const size = image_size(img);
    if (size.w <= 0 || size.h <= 0) return;
    const scale = Math.max(w / size.w, h / size.h);
    const dw = size.w * scale;
    const dh = size.h * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
    ctx.restore();
}

export class draw_room_backdrop_system_definition implements system_type {
    private shown_section_id: string | null = null;
    private shown_theme_id: room_theme_id_type | null = null;
    private from_theme_id: room_theme_id_type | null = null;
    private fade_tick = fade_ticks;

    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const room = active_champion_room(manager);
        if (room && room.section_id !== this.shown_section_id) {
            this.from_theme_id = this.shown_theme_id;
            this.shown_theme_id = room.theme_id;
            this.shown_section_id = room.section_id;
            this.fade_tick = 0;
        }
        if (this.fade_tick < fade_ticks) this.fade_tick += 1;

        const w = this.ctx.canvas.width;
        const h = this.ctx.canvas.height;
        const t = Math.min(1, this.fade_tick / fade_ticks);
        const from_img = this.from_theme_id ? get_asset_image(get_room_theme(this.from_theme_id).backdrop_asset_id) : null;
        const to_img = this.shown_theme_id ? get_asset_image(get_room_theme(this.shown_theme_id).backdrop_asset_id) : null;

        if (from_img && t < 1) draw_cover(this.ctx, from_img, w, h, 1);
        if (to_img) draw_cover(this.ctx, to_img, w, h, from_img ? t : 1);

        if (to_img || from_img) {
            this.ctx.fillStyle = veil;
            this.ctx.fillRect(0, 0, w, h);
        }
    }
}
