import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { entity_type } from "../01_types/entity";
import type { representation_drawable_type } from "../01_types/components/representation_component";
import { draw_representation_drawable } from "./draw_representation_drawable";
import { get_entity_center } from "../03_helpers/math/geometry";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import { is_hero } from "../03_helpers/first_person/first_person";

// Something standing in the world that the hero sees as a flat picture always turned toward her.
// x and y are where it stands on the map; width, height and lift are in world pixels (lift raises it off the floor).
export type first_person_sprite_type = {
    kind: "worker" | "base" | "token";
    entity_id: number;
    x: number;
    y: number;
    width: number;
    height: number;
    lift: number;
    image: HTMLCanvasElement;
    alpha: number;
};

// A worker stands about two thirds as tall as a wall.
const worker_width = 16;
const worker_height = 30;
// Spawners and scrolls are tokens floating a little above the floor, smaller than on the map.
const token_scale = 0.42;
const token_lift = 6;
const base_size = 40;

const picture_cache = new Map<string, HTMLCanvasElement>();

function new_picture(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    return ctx ? { canvas, ctx } : null;
}

// A worker: a body in her team's color with a head on top, drawn once per color.
function worker_picture(color: string): HTMLCanvasElement | null {
    const key = `worker:${color}`;
    const cached = picture_cache.get(key);
    if (cached) return cached;
    const made = new_picture(32, 60);
    if (!made) return null;
    const { canvas, ctx } = made;
    ctx.fillStyle = color;
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(4, 22, 24, 36, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e8cfae";
    ctx.beginPath();
    ctx.arc(16, 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    picture_cache.set(key, canvas);
    return canvas;
}

// A spawner or scroll: its map token, drawn at full strength once per look.
function token_picture(drawable: representation_drawable_type): HTMLCanvasElement | null {
    const key = `token:${JSON.stringify(drawable)}`;
    const cached = picture_cache.get(key);
    if (cached) return cached;
    const made = new_picture(96, 96);
    if (!made) return null;
    const { canvas, ctx } = made;
    const size = drawable.kind === "boardGameDisc" ? (drawable.size ?? drawable.radius ?? 32) : 32;
    ctx.translate(48, 48);
    ctx.scale(44 / size, 44 / size);
    draw_representation_drawable(ctx, 0, 0, drawable);
    picture_cache.set(key, canvas);
    return canvas;
}

// The base: a disc with BASE written on it, in its owner's color.
function base_picture(color: string): HTMLCanvasElement | null {
    const key = `base:${color}`;
    const cached = picture_cache.get(key);
    if (cached) return cached;
    const made = new_picture(80, 80);
    if (!made) return null;
    const { canvas, ctx } = made;
    ctx.fillStyle = color;
    ctx.strokeStyle = "#1a1410";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(40, 40, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = "700 18px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 4;
    ctx.strokeText("BASE", 40, 41);
    ctx.fillStyle = "#f0e6d4";
    ctx.fillText("BASE", 40, 41);
    picture_cache.set(key, canvas);
    return canvas;
}

function team_colors(manager: entity_manager_definition): Map<string, string> {
    const colors = new Map<string, string>();
    for (const p of manager.query(["player"])) {
        const player = p.components.player!;
        colors.set(player.team_id, player.color);
    }
    return colors;
}

// Everything the hero could see standing in the rooms: the other workers, the bases, and the map tokens
// (spawners and recipe scrolls). Walls hide them later, column by column.
export function first_person_sprites(manager: entity_manager_definition, hero: entity_type): first_person_sprite_type[] {
    const colors = team_colors(manager);
    const sprites: first_person_sprite_type[] = [];

    for (const unit of manager.query(["team", "location", "collision"])) {
        if (unit === hero || is_hero(unit) || unit.components.controllable || unit_is_dead(unit)) continue;
        const image = worker_picture(colors.get(unit.components.team!.id) ?? "#c8b090");
        if (!image) continue;
        const at = get_entity_center(unit);
        sprites.push({
            kind: "worker",
            entity_id: unit.id,
            x: at.x,
            y: at.y,
            width: worker_width,
            height: worker_height,
            lift: 0,
            image,
            alpha: 1,
        });
    }

    for (const base of manager.query(["controllable", "location"])) {
        const owner = base.components.controllable!.owner;
        const image = base_picture((owner && colors.get(owner)) || "#8a7a68");
        if (!image) continue;
        const at = get_entity_center(base);
        sprites.push({ kind: "base", entity_id: base.id, x: at.x, y: at.y, width: base_size, height: base_size, lift: 0, image, alpha: 1 });
    }

    for (const e of manager.query(["representation"])) {
        const rep = e.components.representation!;
        if (rep.space !== "world") continue;
        const image = token_picture(rep.drawable);
        if (!image) continue;
        const size = rep.drawable.kind === "boardGameDisc" ? (rep.drawable.size ?? rep.drawable.radius ?? 32) : 32;
        const world = size * 2 * token_scale;
        // On the map an empty spawner is drawn faint; here it never fades below this, so it can still be found.
        sprites.push({
            kind: "token",
            entity_id: e.id,
            x: rep.x,
            y: rep.y,
            width: world,
            height: world,
            lift: token_lift,
            image,
            alpha: Math.max(0.55, rep.alpha),
        });
    }

    return sprites;
}
