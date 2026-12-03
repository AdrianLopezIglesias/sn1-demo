import type { system_type } from "../02_engine/tick_engine";
import {
    find_hero,
    find_nav_grid,
    hero_center,
    hero_field_of_view,
    hero_pick_offer,
    hero_wall_height,
} from "../03_helpers/first_person/first_person";
import { rts2_dock_rect } from "../03_helpers/rts2/rts2_dock_layout";
import { first_person_sprites, type first_person_sprite_type } from "./first_person_sprites";
import { draw_first_person_map } from "./first_person_map";
import { draw_spawner_labels, type drawn_sprite_type } from "./first_person_spawner_labels";

// The world is raycast at half size and scaled up: a quarter of the pixels for the processor, and chunky
// pixels that suit the pixel-art look.
const pixel_size = 2;
// Rays give up after this many grid cells; past that it is all fog anyway.
const max_ray_cells = 256;
// How far, in world pixels, the fog takes half of a wall's color.
const fog_half_distance = 260;
// Sprites farther than this are lost in the fog and skipped; nearer than this they would fill the screen.
const sprite_far = 1400;
const sprite_near = 4;

const fog = { r: 14, g: 12, b: 10 };
const wall = { r: 182, g: 156, b: 124 };
const floor_near = { r: 88, g: 74, b: 58 };
const ceiling_near = { r: 44, g: 38, b: 32 };

type rgb_type = { r: number; g: number; b: number };

// One pixel as the canvas stores it in memory (red in the lowest byte on every common machine).
function pack(r: number, g: number, b: number): number {
    return ((255 << 24) | (Math.round(b) << 16) | (Math.round(g) << 8) | Math.round(r)) >>> 0;
}

// How much of a color is left at this distance; the rest is fog.
function fog_keep(distance: number): number {
    const t = distance / fog_half_distance;
    return 1 / (1 + t * t);
}

function shade(color: rgb_type, light: number, keep: number): number {
    return pack(
        color.r * light * keep + fog.r * (1 - keep),
        color.g * light * keep + fog.g * (1 - keep),
        color.b * light * keep + fog.b * (1 - keep),
    );
}

// The same small brightness change for a wall cell every frame, so walls read as stones, not a flat sheet.
function cell_light(c: number, r: number): number {
    const h = (Math.imul(c, 73856093) ^ Math.imul(r, 19349663)) >>> 0;
    return 0.88 + (h % 1000) / 1000 / 4;
}

type rect_type = { x: number; y: number; w: number; h: number };

// The view fills the screen up to the first panel on the right: the dock, and the selected worker's page panels
// when they are open. The dock input system writes where those panels are on every tick.
function open_view_width(
    canvas: HTMLCanvasElement,
    selection: { hud_panel_rect?: rect_type; hud_extra_rects?: rect_type[] } | undefined,
): number {
    let right = rts2_dock_rect(canvas.width, canvas.height).x;
    for (const rect of [selection?.hud_panel_rect, ...(selection?.hud_extra_rects ?? [])]) {
        if (rect && rect.w > 0 && rect.x > 0) right = Math.min(right, rect.x);
    }
    return right;
}

// Draws what the hero sees into the part of the screen left of the dock, while she is in first person.
// The sky systems (priorities 9 to 20) rest meanwhile, and the dock draws on top of this at 22.
export class draw_first_person_system_definition implements system_type {
    private low: HTMLCanvasElement | null = null;
    private low_ctx: CanvasRenderingContext2D | null = null;
    private image: ImageData | null = null;
    private pixels: Uint32Array | null = null;
    private backdrop: Uint32Array | null = null;
    // How far the wall is in each column of the small canvas, so sprites behind walls are hidden.
    private depth: Float32Array | null = null;

    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: any): void {
        const hero = find_hero(manager);
        const fp = hero?.components.first_person;
        if (!hero || !fp?.active) return;
        const grid = find_nav_grid(manager);
        const player = manager.query(["keyboard_input", "player_selection"])[0];
        const input = player?.components.keyboard_input;
        const canvas = this.ctx.canvas;
        const view_w = Math.max(1, open_view_width(canvas, player?.components.player_selection));
        const view_h = canvas.height;
        const low_w = Math.max(1, Math.ceil(view_w / pixel_size));
        const low_h = Math.max(1, Math.ceil(view_h / pixel_size));
        if (!this.prepare(low_w, low_h)) return;
        const pixels = this.pixels!;

        pixels.set(this.backdrop!);
        const depth = this.depth!;
        depth.fill(Infinity);
        const sprites = first_person_sprites(manager, hero);

        if (grid) {
            const cs = grid.cell_size;
            const eye = hero_center(hero);
            const pos_x = eye.x / cs;
            const pos_y = eye.y / cs;
            const dir_x = Math.cos(fp.yaw);
            const dir_y = Math.sin(fp.yaw);
            const half_tan = Math.tan(hero_field_of_view / 2);
            // The screen plane runs to her right, a quarter turn clockwise from where she faces.
            const plane_x = -dir_y * half_tan;
            const plane_y = dir_x * half_tan;
            const projection = low_w / 2 / half_tan;
            const horizon = low_h / 2;

            for (let column = 0; column < low_w; column++) {
                const camera_x = (2 * (column + 0.5)) / low_w - 1;
                const ray_x = dir_x + plane_x * camera_x;
                const ray_y = dir_y + plane_y * camera_x;

                let cell_c = Math.floor(pos_x);
                let cell_r = Math.floor(pos_y);
                const step_c = ray_x < 0 ? -1 : 1;
                const step_r = ray_y < 0 ? -1 : 1;
                const delta_c = ray_x === 0 ? Infinity : Math.abs(1 / ray_x);
                const delta_r = ray_y === 0 ? Infinity : Math.abs(1 / ray_y);
                let side_c = (ray_x < 0 ? pos_x - cell_c : cell_c + 1 - pos_x) * delta_c;
                let side_r = (ray_y < 0 ? pos_y - cell_r : cell_r + 1 - pos_y) * delta_r;
                let side = 0;
                let hit = false;
                for (let i = 0; i < max_ray_cells; i++) {
                    if (side_c < side_r) {
                        side_c += delta_c;
                        cell_c += step_c;
                        side = 0;
                    } else {
                        side_r += delta_r;
                        cell_r += step_r;
                        side = 1;
                    }
                    if (grid.is_blocked_cell(cell_c, cell_r, false)) {
                        hit = true;
                        break;
                    }
                }
                if (!hit) continue;

                // Distance along where she faces (not along the ray), so walls don't bulge like a fisheye.
                const perp_cells = side === 0 ? side_c - delta_c : side_r - delta_r;
                const distance = Math.max(0.01, perp_cells * cs);
                const height = (hero_wall_height / distance) * projection;
                const top = Math.max(0, Math.floor(horizon - height / 2));
                const bottom = Math.min(low_h - 1, Math.floor(horizon + height / 2));

                // Where along the wall face the ray landed (0 to 1), to darken the seams between stones.
                let along = side === 0 ? pos_y + perp_cells * ray_y : pos_x + perp_cells * ray_x;
                along -= Math.floor(along);
                const seam = along < 0.04 || along > 0.96 ? 0.7 : 1;
                const light = cell_light(cell_c, cell_r) * (side === 1 ? 0.72 : 1) * seam;
                const color = shade(wall, light, fog_keep(distance));
                for (let y = top; y <= bottom; y++) pixels[y * low_w + column] = color;
                depth[column] = distance;
            }
        }

        this.low_ctx!.putImageData(this.image!, 0, 0);
        const drawn = this.draw_sprites(sprites, hero_center(hero), fp.yaw, low_w, low_h);
        const ctx = this.ctx;
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = "rgb(14, 12, 10)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.low!, 0, 0, low_w, low_h, 0, 0, low_w * pixel_size, low_h * pixel_size);
        this.draw_overlay(view_w, view_h, input?.pointer_locked === true);
        draw_spawner_labels(ctx, manager, drawn, pixel_size, view_w, view_h, hero_pick_offer(manager, hero));
        if (grid && input?.held.has("KeyQ")) {
            const eye = hero_center(hero);
            draw_first_person_map(ctx, manager, grid, view_w, view_h, { x: eye.x, y: eye.y, yaw: fp.yaw });
        }
        ctx.restore();
    }

    // Each sprite is turned toward her and drawn far to near, one run of columns at a time,
    // skipping every column where a wall stands closer than it.
    // Returns where each sprite that shows at least one column landed, in small-canvas pixels.
    private draw_sprites(
        sprites: first_person_sprite_type[],
        eye: { x: number; y: number },
        yaw: number,
        low_w: number,
        low_h: number,
    ): drawn_sprite_type[] {
        const drawn: drawn_sprite_type[] = [];
        const ctx = this.low_ctx!;
        const depth = this.depth!;
        const dir_x = Math.cos(yaw);
        const dir_y = Math.sin(yaw);
        const half_tan = Math.tan(hero_field_of_view / 2);
        const projection = low_w / 2 / half_tan;
        const horizon = low_h / 2;
        const eye_height = hero_wall_height / 2;

        const placed: { sprite: first_person_sprite_type; ahead: number; side: number }[] = [];
        for (const sprite of sprites) {
            const rx = sprite.x - eye.x;
            const ry = sprite.y - eye.y;
            // How far in front of her, and how far to her right.
            const ahead = rx * dir_x + ry * dir_y;
            if (ahead < sprite_near || ahead > sprite_far) continue;
            const side = -rx * dir_y + ry * dir_x;
            if (Math.abs(side) > ahead * half_tan + sprite.width) continue;
            placed.push({ sprite, ahead, side });
        }
        placed.sort((a, b) => b.ahead - a.ahead);

        ctx.imageSmoothingEnabled = false;
        for (const { sprite, ahead, side } of placed) {
            const center_x = low_w / 2 + (side / ahead) * projection;
            const width = (sprite.width / ahead) * projection;
            const height = (sprite.height / ahead) * projection;
            const bottom = horizon + ((eye_height - sprite.lift) / ahead) * projection;
            const left = center_x - width / 2;
            const first = Math.max(0, Math.floor(left));
            const last = Math.min(low_w - 1, Math.ceil(left + width) - 1);
            if (last < first) continue;
            ctx.globalAlpha = sprite.alpha * Math.min(1, fog_keep(ahead) * 1.4);
            const image = sprite.image;
            let shows = false;
            let run_start = -1;
            for (let column = first; column <= last + 1; column++) {
                const visible = column <= last && ahead < depth[column];
                if (visible && run_start < 0) run_start = column;
                if (!visible && run_start >= 0) {
                    const sx = ((run_start - left) / width) * image.width;
                    const sw = ((column - run_start) / width) * image.width;
                    ctx.drawImage(image, sx, 0, sw, image.height, run_start, bottom - height, column - run_start, height);
                    run_start = -1;
                    shows = true;
                }
            }
            if (shows) drawn.push({ sprite, ahead, left, top: bottom - height, width, height });
        }
        ctx.globalAlpha = 1;
        return drawn;
    }

    // The crosshair, and a short line of help at the bottom of the view.
    private draw_overlay(view_w: number, view_h: number, locked: boolean) {
        const ctx = this.ctx;
        const cx = Math.round(view_w / 2);
        const cy = Math.round(view_h / 2);
        ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
        ctx.fillRect(cx - 8, cy - 2, 17, 5);
        ctx.fillRect(cx - 2, cy - 8, 5, 17);
        ctx.fillStyle = "#f0e6d4";
        ctx.fillRect(cx - 7, cy - 1, 15, 3);
        ctx.fillRect(cx - 1, cy - 7, 3, 15);

        ctx.font = "700 12px sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "bottom";
        const help = locked
            ? "WASD walk · Shift run · mouse look · Esc free the cursor · F back to the sky"
            : "Click the view to look around · F back to the sky";
        ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
        ctx.fillRect(8, view_h - 28, ctx.measureText(help).width + 16, 22);
        ctx.fillStyle = "#e8dcc8";
        ctx.fillText(help, 16, view_h - 11);
    }

    // Makes the small canvas and its pixel buffer for this size, and paints the ceiling and floor once.
    private prepare(low_w: number, low_h: number): boolean {
        if (this.low && this.low.width === low_w && this.low.height === low_h) return true;
        if (typeof document === "undefined") return false;
        this.low ??= document.createElement("canvas");
        this.low.width = low_w;
        this.low.height = low_h;
        this.low_ctx = this.low.getContext("2d", { willReadFrequently: true });
        if (!this.low_ctx) return false;
        this.image = this.low_ctx.createImageData(low_w, low_h);
        this.pixels = new Uint32Array(this.image.data.buffer);
        this.backdrop = new Uint32Array(low_w * low_h);
        this.depth = new Float32Array(low_w);

        // A row of floor at y lies this far ahead of her eyes; the fog grows with it, like on the walls.
        const half_tan = Math.tan(hero_field_of_view / 2);
        const projection = low_w / 2 / half_tan;
        const horizon = low_h / 2;
        const eye_height = hero_wall_height / 2;
        for (let y = 0; y < low_h; y++) {
            const rows_from_horizon = Math.abs(y + 0.5 - horizon);
            const distance = (eye_height * projection) / Math.max(0.5, rows_from_horizon);
            const color = y < horizon ? shade(ceiling_near, 1, fog_keep(distance)) : shade(floor_near, 1, fog_keep(distance));
            this.backdrop.fill(color, y * low_w, (y + 1) * low_w);
        }
        return true;
    }
}
