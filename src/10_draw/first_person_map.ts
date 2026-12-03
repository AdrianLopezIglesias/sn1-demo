import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { nav_mesh_generator_definition } from "../03_helpers/map/nav_mesh_generator";
import { get_entity_center } from "../03_helpers/math/geometry";

// How much of the world the map shows across the view's shorter side, in world pixels: a zoomed look around her.
const shown_world_span = 1400;

const line_color = "#3fbf4f";
const mark_color = "#7fff7f";
const dim_color = "rgba(63, 191, 79, 0.35)";

// The map's lines, in world pixels as x1, y1, x2, y2: walls (floor meeting rock) and room borders (floor of one
// room meeting floor of the next; rooms touch, with no wall between). Made once per map.
type map_lines_type = { walls: Float32Array; borders: Float32Array };
const lines_cache = new WeakMap<nav_mesh_generator_definition, map_lines_type>();

function map_lines(grid: nav_mesh_generator_definition, manager: entity_manager_definition): map_lines_type {
    const cached = lines_cache.get(grid);
    if (cached) return cached;
    const cs = grid.cell_size;
    // Which room each cell belongs to (0 = none), from the rooms' rectangles.
    const room_of = new Int32Array(grid.cols * grid.rows);
    let room_number = 0;
    for (const holder of manager.query(["board_game_section"])) {
        const section = holder.components.board_game_section!;
        if (section.kind !== "chamber") continue;
        room_number += 1;
        for (const rect of section.rects) {
            const c0 = Math.max(0, Math.floor(rect.x / cs));
            const r0 = Math.max(0, Math.floor(rect.y / cs));
            const c1 = Math.min(grid.cols - 1, Math.floor((rect.x + rect.w - 0.01) / cs));
            const r1 = Math.min(grid.rows - 1, Math.floor((rect.y + rect.h - 0.01) / cs));
            for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) room_of[r * grid.cols + c] = room_number;
        }
    }
    const room_at = (c: number, r: number) => (grid.in_bounds(c, r) ? room_of[r * grid.cols + c]! : 0);
    const walls: number[] = [];
    const borders: number[] = [];
    for (let c = 0; c < grid.cols; c++) {
        for (let r = 0; r < grid.rows; r++) {
            if (grid.is_blocked_cell(c, r, false)) continue;
            const x = c * cs;
            const y = r * cs;
            const here = room_at(c, r);
            const sides: [number, number, number, number, number, number][] = [
                [c, r - 1, x, y, x + cs, y],
                [c, r + 1, x, y + cs, x + cs, y + cs],
                [c - 1, r, x, y, x, y + cs],
                [c + 1, r, x + cs, y, x + cs, y + cs],
            ];
            for (const [nc, nr, x1, y1, x2, y2] of sides) {
                if (grid.is_blocked_cell(nc, nr, false)) {
                    walls.push(x1, y1, x2, y2);
                    continue;
                }
                // Each border between two floor cells is drawn once, from the cell with the lower room number.
                const there = room_at(nc, nr);
                if (here !== there && here < there) borders.push(x1, y1, x2, y2);
            }
        }
    }
    const lines = { walls: new Float32Array(walls), borders: new Float32Array(borders) };
    lines_cache.set(grid, lines);
    return lines;
}

// While Q is held: a zoomed map around her, north up, drawn only in green lines. Walls are bright lines, the
// borders between touching rooms are dim lines, spawners are small rings, bases are larger squares,
// and her arrow sits in the middle pointing where she looks.
export function draw_first_person_map(
    ctx: CanvasRenderingContext2D,
    manager: entity_manager_definition,
    grid: nav_mesh_generator_definition,
    view_w: number,
    view_h: number,
    hero: { x: number; y: number; yaw: number },
): void {
    const scale = Math.min(view_w, view_h) / shown_world_span;
    const cx = view_w / 2;
    const cy = view_h / 2;
    const to_x = (x: number) => cx + (x - hero.x) * scale;
    const to_y = (y: number) => cy + (y - hero.y) * scale;
    // The world rectangle the view covers, so only what shows is drawn.
    const half_w = view_w / 2 / scale;
    const half_h = view_h / 2 / scale;
    const min_x = hero.x - half_w;
    const max_x = hero.x + half_w;
    const min_y = hero.y - half_h;
    const max_y = hero.y + half_h;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, view_w, view_h);
    ctx.clip();
    ctx.fillStyle = "rgba(4, 8, 5, 0.9)";
    ctx.fillRect(0, 0, view_w, view_h);

    const lines = map_lines(grid, manager);
    const stroke_lines = (edges: Float32Array, color: string, width: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.beginPath();
        for (let i = 0; i < edges.length; i += 4) {
            const x1 = edges[i]!;
            const y1 = edges[i + 1]!;
            const x2 = edges[i + 2]!;
            const y2 = edges[i + 3]!;
            if (Math.max(x1, x2) < min_x || Math.min(x1, x2) > max_x || Math.max(y1, y2) < min_y || Math.min(y1, y2) > max_y) continue;
            ctx.moveTo(to_x(x1), to_y(y1));
            ctx.lineTo(to_x(x2), to_y(y2));
        }
        ctx.stroke();
    };
    stroke_lines(lines.borders, dim_color, 1);
    stroke_lines(lines.walls, line_color, 2);

    ctx.strokeStyle = mark_color;
    ctx.lineWidth = 2;
    for (const spawner of manager.query(["rts2_mana_generator", "location"])) {
        const at = get_entity_center(spawner);
        if (at.x < min_x || at.x > max_x || at.y < min_y || at.y > max_y) continue;
        ctx.beginPath();
        ctx.arc(to_x(at.x), to_y(at.y), 6, 0, Math.PI * 2);
        ctx.stroke();
    }
    for (const base of manager.query(["controllable", "location"])) {
        const at = get_entity_center(base);
        if (at.x < min_x || at.x > max_x || at.y < min_y || at.y > max_y) continue;
        ctx.strokeRect(to_x(at.x) - 11, to_y(at.y) - 11, 22, 22);
        ctx.strokeRect(to_x(at.x) - 6, to_y(at.y) - 6, 12, 12);
    }

    // Her arrow, with a faint line showing where she looks.
    ctx.strokeStyle = dim_color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(hero.yaw) * 60, cy + Math.sin(hero.yaw) * 60);
    ctx.stroke();
    ctx.translate(cx, cy);
    ctx.rotate(hero.yaw);
    ctx.strokeStyle = mark_color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
}
