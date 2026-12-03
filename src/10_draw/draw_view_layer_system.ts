import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { entity_type } from "../01_types/entity";
import { get_displaying_views_sorted } from "../03_helpers/view/view_helpers";
import { get_sprite_preview_library } from "../03_helpers/sprite/apply_sprite_preview";
import { get_asset_image } from "../12_assets/asset_registry";
import { draw_representation_drawable } from "./draw_representation_drawable";
import { draw_fx_fire_at } from "./draw_fx_fire";

/**
 * Draws each displaying View in zIndex order:
 * chrome -> representations -> buttons, clipped to the view rect.
 * This keeps lower views (gems/main) under higher views (modals).
 */
export class draw_view_layer_system_definition implements system_type {
    private image_cache = new Map<string, HTMLImageElement>();
    private tick = 0;

    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        this.tick = tick;
        const views = get_displaying_views_sorted(manager);
        const reps = manager.query(["representation"]);
        const buttons = manager.query(["location", "size", "button"]);

        if (views.length === 0) {
            for (const e of reps) {
                if (e.components.representation!.space === "world") continue;
                this.draw_rep(e);
            }
            for (const e of buttons) this.draw_button(e);
            return;
        }

        const reps_by_view = new Map<number, entity_type[]>();
        const buttons_by_view = new Map<number, entity_type[]>();
        const unassigned_reps: entity_type[] = [];
        const unassigned_buttons: entity_type[] = [];

        for (const e of reps) {
            const rep = e.components.representation!;
            if (rep.space === "world") continue;

            const vid = e.components.view_membership?.view_id;
            if (vid === undefined) {
                unassigned_reps.push(e);
                continue;
            }
            const list = reps_by_view.get(vid) ?? [];
            list.push(e);
            reps_by_view.set(vid, list);
        }

        for (const e of buttons) {
            const vid = e.components.view_membership?.view_id;
            if (vid === undefined) {
                unassigned_buttons.push(e);
                continue;
            }
            const list = buttons_by_view.get(vid) ?? [];
            list.push(e);
            buttons_by_view.set(vid, list);
        }

        for (const view_ent of views) {
            const v = view_ent.components.view!;
            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.rect(v.x, v.y, v.width, v.height);
            this.ctx.clip();

            this.draw_chrome(v);

            // Unassigned content only on the designated game/main view.
            if (v.name === "main") {
                for (const e of unassigned_reps) this.draw_rep(e);
                for (const e of unassigned_buttons) this.draw_button(e);
            }

            for (const e of reps_by_view.get(view_ent.id) ?? []) this.draw_rep(e);
            for (const e of buttons_by_view.get(view_ent.id) ?? []) this.draw_button(e);

            this.ctx.restore();
        }
    }

    private draw_chrome(v: {
        x: number;
        y: number;
        width: number;
        height: number;
        draw_chrome: boolean;
        background: string;
        border: string;
        draggable: boolean;
        drag_bar_height: number;
    }): void {
        if (!v.draw_chrome) return;

        this.ctx.save();
        this.ctx.globalAlpha = 1;
        this.ctx.globalCompositeOperation = "source-over";
        this.ctx.fillStyle = v.background || "#000000";
        this.ctx.fillRect(v.x, v.y, v.width, v.height);

        if (v.draggable && v.drag_bar_height > 0) {
            this.ctx.fillStyle = "#1a1a1a";
            this.ctx.fillRect(v.x, v.y, v.width, Math.min(v.drag_bar_height, v.height));
        }

        this.ctx.strokeStyle = v.border || "#ffffff";
        this.ctx.lineWidth = 3;
        this.ctx.strokeRect(v.x + 1.5, v.y + 1.5, v.width - 3, v.height - 3);
        this.ctx.restore();
    }

    private draw_rep(e: entity_type): void {
        const rep = e.components.representation!;
        const fx = e.components.fx_fire;
        if (fx && fx.space === "screen") {
            const age = this.tick - fx.created_at_tick;
            if (age >= 0 && (fx.duration_ticks <= 0 || age < fx.duration_ticks)) {
                draw_fx_fire_at(this.ctx, rep.x, rep.y, fx, this.tick);
            }
        }

        this.ctx.save();
        this.ctx.globalAlpha = rep.alpha;
        draw_representation_drawable(this.ctx, rep.x, rep.y, rep.drawable);

        const preview = e.components.sprite_preview;
        if (preview) {
            const library = get_sprite_preview_library();
            const entry = library[preview.index];
            const label = entry ? `${preview.index + 1}/${library.length}  ${entry.label}` : "empty library";
            this.ctx.globalAlpha = 1;
            this.ctx.fillStyle = "#ffffff";
            this.ctx.font = "14px Arial";
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "top";
            this.ctx.fillText(label, rep.x, rep.y + preview.size / 2 + 10);
        }

        this.ctx.restore();
    }

    private draw_button(e: entity_type): void {
        const loc = e.components.location!;
        const size = e.components.size!;
        const state = e.components.button!;
        const bg = state.background;
        const is_url = bg && (bg.startsWith("http") || bg.startsWith("data:image"));
        const icon_img = state.icon_asset_id ? get_asset_image(state.icon_asset_id) : null;

        if (icon_img) {
            this.ctx.save();
            this.ctx.beginPath();
            this.ctx.rect(loc.x.value, loc.y.value, size.width, size.height);
            this.ctx.clip();
            const side = Math.max(size.width, size.height);
            this.ctx.drawImage(
                icon_img,
                loc.x.value + (size.width - side) / 2,
                loc.y.value + (size.height - side) / 2 - size.height * 0.04,
                side,
                side,
            );
            this.ctx.restore();
        } else if (is_url) {
            if (!this.image_cache.has(bg)) {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.src = bg;
                this.image_cache.set(bg, img);
            }
            const img = this.image_cache.get(bg)!;
            if (img.complete && img.naturalWidth !== 0) {
                const scale = size.width / img.naturalWidth;
                const source_height = size.height / scale;
                const safe_height = Math.min(source_height, img.naturalHeight);
                const dest_height = safe_height * scale;
                this.ctx.drawImage(img, 0, 0, img.naturalWidth, safe_height, loc.x.value, loc.y.value, size.width, dest_height);
            } else {
                this.ctx.fillStyle = "white";
                this.ctx.fillRect(loc.x.value, loc.y.value, size.width, size.height);
            }
        } else {
            if (state.state === "active") this.ctx.fillStyle = "gray";
            else if (state.state === "disabled") this.ctx.fillStyle = "darkgray";
            else this.ctx.fillStyle = bg || "white";
            this.ctx.fillRect(loc.x.value, loc.y.value, size.width, size.height);
        }

        this.ctx.strokeStyle = icon_img && bg && !is_url ? bg : "black";
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(loc.x.value, loc.y.value, size.width, size.height);

        if (state.text) {
            this.ctx.fillStyle = "black";
            this.ctx.font = "16px Arial";
            this.ctx.textAlign = "center";
            this.ctx.textBaseline = "middle";
            this.ctx.fillText(state.text, loc.x.value + size.width / 2, loc.y.value + size.height / 2);
        }
    }
}
