import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { hero_pick_offer_type } from "../03_helpers/first_person/first_person";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import type { first_person_sprite_type } from "./first_person_sprites";

// Where a sprite landed on the small canvas this frame (only the ones with at least one column in view).
export type drawn_sprite_type = {
    sprite: first_person_sprite_type;
    ahead: number;
    left: number;
    top: number;
    width: number;
    height: number;
};

// Labels show on spawners up to this far away, fading out over the last stretch.
const label_full_distance = 280;
const label_gone_distance = 520;
// A spawner smaller than this on screen (in screen pixels) gets no label: it would only be clutter.
const label_min_width = 14;

const label_w = 96;
const label_h = 30;
const bar_h = 5;

function resource_name(resource_id: string): string {
    return get_rts2_resource(resource_id)?.name ?? resource_id.replace(/_/g, " ");
}

function resource_color(resource_id: string): string {
    return get_rts2_resource(resource_id)?.fill_color ?? "#c8b090";
}

// Over each spawner in view: what it holds out of its room ("Sun 3/6"), and a bar filling toward the next spawn.
// Over the one in reach: a floating button saying what E does.
export function draw_spawner_labels(
    ctx: CanvasRenderingContext2D,
    manager: entity_manager_definition,
    drawn: drawn_sprite_type[],
    pixel_size: number,
    view_w: number,
    view_h: number,
    offer: hero_pick_offer_type | undefined,
): void {
    ctx.save();
    ctx.textBaseline = "middle";
    let button_anchor: { x: number; y: number } | null = null;

    for (const placed of drawn) {
        const entity = manager.get(placed.sprite.entity_id);
        const gen = entity?.components.rts2_mana_generator;
        if (!gen) continue;
        const center_x = (placed.left + placed.width / 2) * pixel_size;
        const top = placed.top * pixel_size;
        const is_offer = offer?.spawner.id === placed.sprite.entity_id;
        if (is_offer) button_anchor = { x: center_x, y: top - label_h - 10 };
        if (placed.ahead > label_gone_distance || placed.width * pixel_size < label_min_width) continue;

        const fade =
            placed.ahead <= label_full_distance
                ? 1
                : 1 - (placed.ahead - label_full_distance) / (label_gone_distance - label_full_distance);
        const x = Math.round(center_x - label_w / 2);
        const y = Math.round(top - label_h - 4);
        const full = gen.stored >= gen.max_storage;
        const progress = full ? 1 : Math.max(0, Math.min(1, gen.spawn_progress));

        ctx.globalAlpha = Math.max(0, fade);
        ctx.fillStyle = "rgba(12, 10, 9, 0.85)";
        ctx.fillRect(x, y, label_w, label_h);
        ctx.strokeStyle = is_offer ? "#f0e6d4" : "#6a5a48";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, label_w - 1, label_h - 1);
        ctx.font = "700 11px sans-serif";
        ctx.textAlign = "left";
        ctx.fillStyle = "#e8dcc8";
        ctx.fillText(resource_name(gen.resource_id), x + 6, y + 10);
        ctx.textAlign = "right";
        ctx.fillStyle = gen.stored > 0 ? "#f0e6d4" : "#8a7a68";
        ctx.fillText(`${gen.stored}/${gen.max_storage}`, x + label_w - 6, y + 10);
        ctx.fillStyle = "#1a1410";
        ctx.fillRect(x + 6, y + 19, label_w - 12, bar_h);
        ctx.fillStyle = resource_color(gen.resource_id);
        ctx.fillRect(x + 6, y + 19, (label_w - 12) * progress, bar_h);
    }
    ctx.globalAlpha = 1;

    if (offer) {
        // A spawner in reach but hidden (right under her nose) still gets its button, just under the crosshair.
        const anchor = button_anchor ?? { x: view_w / 2, y: view_h / 2 + 48 };
        draw_pick_button(ctx, anchor, view_w, offer);
    }
    ctx.restore();
}

function draw_pick_button(ctx: CanvasRenderingContext2D, anchor: { x: number; y: number }, view_w: number, offer: hero_pick_offer_type) {
    const gen = offer.spawner.components.rts2_mana_generator!;
    const name = resource_name(offer.resource_id);
    const text =
        offer.state === "pick"
            ? `Pick ${offer.amount} ${name}`
            : offer.state === "bag_full"
              ? "Bag full"
              : `Empty · next ${Math.floor(Math.max(0, Math.min(1, gen.spawn_progress)) * 100)}%`;
    const ready = offer.state === "pick";
    ctx.font = "700 13px sans-serif";
    const key_w = 22;
    const h = 30;
    const w = key_w + 10 + ctx.measureText(text).width + 14;
    const x = Math.round(Math.max(8, Math.min(view_w - w - 8, anchor.x - w / 2)));
    const y = Math.round(Math.max(8, anchor.y - h));

    ctx.fillStyle = "rgba(12, 10, 9, 0.92)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = ready ? resource_color(offer.resource_id) : "#6a5a48";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = ready ? "#f0e6d4" : "#6a5a48";
    ctx.beginPath();
    ctx.roundRect(x + 5, y + 4, key_w, h - 8, 4);
    ctx.fill();
    ctx.fillStyle = "#1a1410";
    ctx.textAlign = "center";
    ctx.fillText("E", x + 5 + key_w / 2, y + h / 2 + 1);

    ctx.textAlign = "left";
    ctx.fillStyle = ready ? "#f0e6d4" : "#a89880";
    ctx.fillText(text, x + key_w + 14, y + h / 2 + 1);
}
