import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { board_view_component_type } from "../../01_types/components/board_view_component";
import type { camera_component_type } from "../../01_types/components/camera_component";
import { clamp } from "../math/clamp";
import { find_view_by_name } from "../view/view_helpers";
import { champion_card_w } from "./champion_card_layout";
import { hand_card_h } from "./hand_cards";
import { explore_map_well } from "./explore_map_layout";
import { god_sim_map_well } from "../godsim/god_sim_layout";
import { god_sim002_map_well } from "../godsim002/god_sim002_layout";

export type board_view_rect_type = {
    x: number;
    y: number;
    w: number;
    h: number;
};

export type world_view_rect_type = {
    x: number;
    y: number;
    w: number;
    h: number;
};

export const board_well_gap = 28;
const board_well_top = 12;
const board_well_max_w = 1100;
const board_well_max_h = 720;

export function board_view_well(view_w: number, view_h: number): board_view_rect_type {
    const avail_x = champion_card_w + board_well_gap * 2;
    const avail_y = board_well_top;
    const avail_w = Math.max(120, view_w - 2 * avail_x);
    const avail_h = Math.max(120, view_h - (hand_card_h + 48) - avail_y);
    const w = Math.round(Math.min(board_well_max_w, avail_w));
    const h = Math.round(Math.min(board_well_max_h, avail_h));
    return {
        x: Math.round(avail_x + (avail_w - w) / 2),
        y: Math.round(avail_y + Math.max(0, (avail_h - h) / 2)),
        w,
        h,
    };
}

export function get_board_view(manager: entity_manager_definition): board_view_component_type | undefined {
    return manager.query(["board_view"])[0]?.components.board_view;
}

export function get_board_view_well(manager: entity_manager_definition): board_view_rect_type | undefined {
    if (!get_board_view(manager)) return undefined;
    const map = find_view_by_name(manager, "map")?.components.view;
    if (map && manager.query(["god_sim_session"]).length > 0) {
        return god_sim_map_well(map.width, map.height);
    }
    if (map && (manager.query(["god_sim002_sim"]).length > 0 || manager.query(["god_sim002_session"]).length > 0)) {
        return god_sim002_map_well(map.width, map.height);
    }
    if (map) return explore_map_well(map.width, map.height);
    const view = find_view_by_name(manager, "main")?.components.view;
    if (!view) return undefined;
    return board_view_well(view.width, view.height);
}

export function apply_board_camera(ctx: CanvasRenderingContext2D, cam: camera_component_type, well: board_view_rect_type): void {
    const well_x = Math.round(well.x);
    const well_y = Math.round(well.y);
    ctx.save();
    ctx.beginPath();
    ctx.rect(well_x, well_y, Math.round(well.w), Math.round(well.h));
    ctx.clip();
    ctx.translate(well_x, well_y);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
}

export function world_to_board_screen(
    world_x: number,
    world_y: number,
    cam: camera_component_type,
    well: board_view_rect_type,
): { x: number; y: number } {
    return {
        x: well.x + (world_x - cam.x) * cam.zoom,
        y: well.y + (world_y - cam.y) * cam.zoom,
    };
}

export function screen_to_board_world(
    screen_x: number,
    screen_y: number,
    cam: camera_component_type,
    well: board_view_rect_type,
): { x: number; y: number } {
    return {
        x: cam.x + (screen_x - well.x) / cam.zoom,
        y: cam.y + (screen_y - well.y) / cam.zoom,
    };
}

export function write_world_mouse(
    manager: entity_manager_definition,
    input: {
        mouse: { x: number; y: number };
        world_mouse: { x: number; y: number };
    },
    cam: camera_component_type | undefined,
): void {
    const well = get_board_view_well(manager);
    if (cam && well) {
        const point = screen_to_board_world(input.mouse.x, input.mouse.y, cam, well);
        input.world_mouse.x = point.x;
        input.world_mouse.y = point.y;
        return;
    }
    if (!cam) {
        input.world_mouse.x = input.mouse.x;
        input.world_mouse.y = input.mouse.y;
        return;
    }
    input.world_mouse.x = input.mouse.x / cam.zoom + cam.x;
    input.world_mouse.y = input.mouse.y / cam.zoom + cam.y;
}

export function clamp_board_camera(cam: camera_component_type, bounds: board_view_component_type, well: board_view_rect_type): void {
    const view_w = well.w / cam.zoom;
    const view_h = well.h / cam.zoom;
    if (bounds.world_w <= view_w) {
        cam.x = bounds.world_x - (view_w - bounds.world_w) / 2;
    } else {
        cam.x = clamp(cam.x, bounds.world_x, bounds.world_x + bounds.world_w - view_w);
    }
    if (bounds.world_h <= view_h) {
        cam.y = bounds.world_y - (view_h - bounds.world_h) / 2;
    } else {
        cam.y = clamp(cam.y, bounds.world_y, bounds.world_y + bounds.world_h - view_h);
    }
    cam.x = Math.round(cam.x);
    cam.y = Math.round(cam.y);
}

export function get_board_camera_world_rect(manager: entity_manager_definition): world_view_rect_type | undefined {
    const cam = manager.query(["camera"])[0]?.components.camera;
    const well = get_board_view_well(manager);
    if (!cam || !well) return undefined;
    return {
        x: cam.x,
        y: cam.y,
        w: well.w / cam.zoom,
        h: well.h / cam.zoom,
    };
}

export function world_rect_overlaps(x: number, y: number, w: number, h: number, view: world_view_rect_type, pad = 24): boolean {
    return x < view.x + view.w + pad && x + w > view.x - pad && y < view.y + view.h + pad && y + h > view.y - pad;
}

export function focus_camera_on_world_point(manager: entity_manager_definition, x: number, y: number): void {
    const cam = manager.query(["camera"])[0]?.components.camera;
    if (!cam) return;
    const bounds = get_board_view(manager);
    const well = get_board_view_well(manager);
    if (bounds && well) {
        cam.x = x - well.w / (2 * cam.zoom);
        cam.y = y - well.h / (2 * cam.zoom);
        clamp_board_camera(cam, bounds, well);
        return;
    }
    const view = find_view_by_name(manager, "main")?.components.view;
    const view_w = view?.width ?? 1900;
    const view_h = view?.height ?? 900;
    cam.x = x - view_w / (2 * cam.zoom);
    cam.y = y - view_h / (2 * cam.zoom);
}
