import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import type {
    board_game_section_component_type,
    board_game_slot_section_type,
    chamber_rect_type,
} from "../01_types/components/board_game_section_component";
import { point_in_circle, rect_corners, voronoi_cell_polygon, type vec2_type } from "../03_helpers/boardgame/voronoi";
import { current_player_id, get_match_flow } from "../03_helpers/boardgame/match_flow";
import { get_board_game_combat } from "../03_helpers/boardgame/get_board_game_combat";
import {
    get_observed_entity,
    is_entity_observation_mode,
    observation_card_rect,
    observed_entity_key,
    observed_entity_origin,
} from "../03_helpers/boardgame/entity_observation";
import { draw_observed_entity_card } from "./draw_entity_observe_card";
import { mana_drop_count } from "../07_data/boardgame001_phases";
import { section_neighbor_ids } from "../03_helpers/boardgame/board_cells";
import { board_game_portal_hex } from "../03_helpers/boardgame/portal_colors";
import { portal_destinations } from "../03_helpers/boardgame/portal_travel";
import { can_cross } from "../03_helpers/boardgame/dungeon_doors";
import type { board_game_portal_color_type } from "../01_types/boardgame/board_game_types";
import type { observed_entity_type } from "../01_types/boardgame/observed_entity";
import {
    clear_champion_move_hotspots,
    draw_card_tooltip,
    draw_champion_card,
    read_screen_mouse,
    type card_hotspot_type,
} from "./draw_champion_card";
import { draw_portal_glyph } from "./draw_portal_glyph";
import { draw_room_dressing } from "./draw_room_dressing";
import { get_board_view_well, world_rect_overlaps, type world_view_rect_type } from "../03_helpers/boardgame/board_camera";

const cell_fills = [
    "rgba(120, 180, 255, 0.08)",
    "rgba(255, 160, 120, 0.08)",
    "rgba(140, 255, 170, 0.08)",
    "rgba(220, 160, 255, 0.08)",
    "rgba(255, 220, 120, 0.08)",
    "rgba(120, 230, 230, 0.08)",
    "rgba(255, 140, 180, 0.08)",
    "rgba(180, 200, 255, 0.08)",
];

const hover_fill = "rgba(255, 230, 100, 0.42)";
const hover_stroke = "rgba(255, 250, 180, 1)";
const target_stroke = "rgba(255, 240, 120, 1)";

const room_fills = [
    "rgba(62, 50, 40, 0.94)",
    "rgba(52, 48, 42, 0.94)",
    "rgba(58, 46, 36, 0.94)",
    "rgba(48, 52, 46, 0.94)",
    "rgba(66, 52, 44, 0.94)",
    "rgba(44, 42, 40, 0.94)",
    "rgba(56, 44, 38, 0.94)",
    "rgba(50, 46, 40, 0.94)",
];
const room_floor = "rgba(86, 70, 54, 0.28)";
const pipe_fill = "rgba(28, 24, 22, 0.94)";
const pipe_floor = "rgba(48, 40, 34, 0.22)";
const stone_stroke = "rgba(98, 82, 64, 0.95)";
const dungeon_void = "rgba(10, 8, 7, 0.92)";

function stroke_poly(ctx: CanvasRenderingContext2D, poly: vec2_type[]) {
    if (poly.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) {
        ctx.lineTo(poly[i].x, poly[i].y);
    }
    ctx.closePath();
    ctx.stroke();
}

function fill_poly(ctx: CanvasRenderingContext2D, poly: vec2_type[]) {
    if (poly.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) {
        ctx.lineTo(poly[i].x, poly[i].y);
    }
    ctx.closePath();
    ctx.fill();
}

type voronoi_board_draw_type = {
    board_center: vec2_type;
    board_width: number;
    board_height: number;
    sites: vec2_type[];
    section_ids: string[];
};

function group_voronoi(sections: board_game_section_component_type[]): voronoi_board_draw_type[] {
    const map = new Map<string, voronoi_board_draw_type>();
    for (const s of sections) {
        if (s.kind !== "voronoi") continue;
        const key = `${s.board_center.x},${s.board_center.y},${s.board_width}x${s.board_height}`;
        let board = map.get(key);
        if (!board) {
            board = {
                board_center: s.board_center,
                board_width: s.board_width,
                board_height: s.board_height,
                sites: [],
                section_ids: [],
            };
            map.set(key, board);
        }
        board.sites.push(s.center);
        board.section_ids.push(s.section_id);
    }
    return [...map.values()];
}

function fillRect(ctx: CanvasRenderingContext2D, r: chamber_rect_type): void {
    ctx.fillRect(r.x, r.y, r.w, r.h);
}

function strokeRect(ctx: CanvasRenderingContext2D, r: chamber_rect_type): void {
    ctx.strokeRect(r.x, r.y, r.w, r.h);
}

function chamber_in_view(rects: readonly chamber_rect_type[], view?: world_view_rect_type): boolean {
    if (!view) return true;
    return rects.some((r) => world_rect_overlaps(r.x, r.y, r.w, r.h, view));
}

export function draw_chamber_dungeon(
    ctx: CanvasRenderingContext2D,
    sections: board_game_section_component_type[],
    passages: { rects: chamber_rect_type[] }[],
    tick: number,
    view?: world_view_rect_type,
    with_portal_glyphs: boolean = true,
): void {
    const chambers = sections.filter((s) => s.kind === "chamber" && s.chamber_role === "room");
    if (chambers.length === 0) return;

    let min_x = Infinity;
    let min_y = Infinity;
    let max_x = -Infinity;
    let max_y = -Infinity;
    for (const s of chambers) {
        if (s.kind !== "chamber") continue;
        for (const r of s.rects) {
            min_x = Math.min(min_x, r.x);
            min_y = Math.min(min_y, r.y);
            max_x = Math.max(max_x, r.x + r.w);
            max_y = Math.max(max_y, r.y + r.h);
        }
    }
    for (const passage of passages) {
        for (const r of passage.rects) {
            min_x = Math.min(min_x, r.x);
            min_y = Math.min(min_y, r.y);
            max_x = Math.max(max_x, r.x + r.w);
            max_y = Math.max(max_y, r.y + r.h);
        }
    }
    ctx.save();
    ctx.fillStyle = dungeon_void;
    ctx.fillRect(min_x - 18, min_y - 18, max_x - min_x + 36, max_y - min_y + 36);
    ctx.strokeStyle = "rgba(70, 56, 42, 0.8)";
    ctx.lineWidth = 3;
    ctx.strokeRect(min_x - 18, min_y - 18, max_x - min_x + 36, max_y - min_y + 36);

    for (const passage of passages) {
        if (!chamber_in_view(passage.rects, view)) continue;
        for (const r of passage.rects) {
            ctx.fillStyle = pipe_fill;
            fillRect(ctx, r);
            ctx.fillStyle = pipe_floor;
            ctx.fillRect(r.x + 3, r.y + 3, Math.max(2, r.w - 6), Math.max(2, r.h - 6));
            ctx.strokeStyle = stone_stroke;
            ctx.lineWidth = 1.5;
            strokeRect(ctx, r);
        }
    }

    const rooms = chambers;

    let room_index = 0;
    for (const s of rooms) {
        if (s.kind !== "chamber") continue;
        const fill = room_fills[room_index % room_fills.length];
        room_index++;
        if (!chamber_in_view(s.rects, view)) continue;
        if (s.dressing) {
            draw_room_dressing(ctx, s.dressing);
        }
        for (const r of s.rects) {
            if (!s.dressing) {
                ctx.fillStyle = fill;
                fillRect(ctx, r);
                ctx.fillStyle = room_floor;
                ctx.fillRect(r.x + 6, r.y + 6, Math.max(4, r.w - 12), Math.max(4, r.h - 12));
                ctx.strokeStyle = stone_stroke;
                ctx.lineWidth = 2;
                strokeRect(ctx, r);
            }
        }
        if (with_portal_glyphs && s.portal_color) {
            draw_portal_glyph(ctx, s.rects, s.portal_color, tick);
        }
    }
    ctx.restore();
}

// Only the portal glyphs of the rooms in view. They pulse with the tick, so they are drawn fresh every frame
// on top of a floor that was drawn without them.
export function draw_chamber_portal_glyphs(
    ctx: CanvasRenderingContext2D,
    sections: board_game_section_component_type[],
    tick: number,
    view?: world_view_rect_type,
): void {
    for (const s of sections) {
        if (s.kind !== "chamber" || s.chamber_role !== "room" || !s.portal_color) continue;
        if (!chamber_in_view(s.rects, view)) continue;
        draw_portal_glyph(ctx, s.rects, s.portal_color, tick);
    }
}

export function draw_chamber_highlights(
    ctx: CanvasRenderingContext2D,
    sections: board_game_section_component_type[],
    hover_cells: Set<string>,
    portal_cells: Map<string, board_game_portal_color_type>,
): void {
    ctx.save();
    for (const s of sections) {
        if (s.kind !== "chamber" || s.chamber_role !== "room") continue;
        const is_hover = hover_cells.has(s.section_id);
        const portal_dest = portal_cells.get(s.section_id);
        if (!is_hover && !portal_dest) continue;
        for (const r of s.rects) {
            if (is_hover) {
                ctx.strokeStyle = hover_stroke;
                ctx.lineWidth = 3.5;
                strokeRect(ctx, r);
            } else if (portal_dest) {
                ctx.strokeStyle = board_game_portal_hex[portal_dest];
                ctx.lineWidth = 3;
                ctx.strokeRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8);
            }
        }
    }
    ctx.restore();
}

function slot_at_point(sections: board_game_section_component_type[], x: number, y: number): board_game_slot_section_type | null {
    let best: board_game_slot_section_type | null = null;
    let best_dist = Infinity;
    for (const s of sections) {
        if (s.kind !== "slot") continue;
        if (!point_in_circle(x, y, s.center, s.radius)) continue;
        const d = Math.hypot(x - s.center.x, y - s.center.y);
        if (d < best_dist) {
            best_dist = d;
            best = s;
        }
    }
    return best;
}

type highlight_state_type = {
    hover_cells: Set<string>;
    hot_slot_ids: Set<string>;
    portal_cells: Map<string, board_game_portal_color_type>;
};

export function highlight_state(manager: entity_manager_definition): highlight_state_type {
    const hover_cells = new Set<string>();
    const hot_slot_ids = new Set<string>();
    const portal_cells = new Map<string, board_game_portal_color_type>();

    const combat = get_board_game_combat(manager);
    const location_opts = combat?.pending_cast?.option_section_ids ?? [];
    if (location_opts.length > 0) {
        for (const id of location_opts) hover_cells.add(id);
        return { hover_cells, hot_slot_ids, portal_cells };
    }

    const flow = get_match_flow(manager);
    if (!flow?.active_marker_piece_id) {
        return { hover_cells, hot_slot_ids, portal_cells };
    }

    const marker = manager.get(flow.active_marker_piece_id);
    const piece = marker?.components.board_game_piece;
    if (!piece) return { hover_cells, hot_slot_ids, portal_cells };

    for (const e of manager.query(["board_game_section"])) {
        const s = e.components.board_game_section!;
        if (s.section_id !== piece.section_id) continue;
        for (const n of section_neighbor_ids(s)) {
            if (can_cross(manager, piece.champion_id, piece.section_id, n)) {
                hover_cells.add(n);
            }
        }
        if (s.kind === "chamber" && s.portal_color) {
            for (const dest of portal_destinations(manager, piece.section_id)) {
                portal_cells.set(dest, s.portal_color);
            }
        }
    }

    return { hover_cells, hot_slot_ids, portal_cells };
}

export class draw_board_game_section_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition, _rng: unknown, tick: number): void {
        const sections = manager.query(["board_game_section"]).map((e) => e.components.board_game_section!);
        const { hover_cells, portal_cells } = highlight_state(manager);

        clear_champion_move_hotspots();
        draw_match_hud(this.ctx, manager);
        draw_player_boxes(this.ctx, manager);

        const combat = get_board_game_combat(manager);
        const option_ids = new Set([
            ...(combat?.pending_cast?.option_champion_ids ?? []),
            ...(combat?.pending_transfer?.option_champion_ids ?? []),
        ]);
        const card_hotspots: card_hotspot_type[] = [];
        const observed = get_observed_entity(manager);
        const observed_champ_id = observed?.kind === "champion" ? observed.champion_id : null;

        for (const e of manager.query(["board_game_section"])) {
            const s = e.components.board_game_section!;
            if (s.kind !== "box") continue;
            const champ = e.components.board_game_champion;
            if (champ && champ.champion_id === observed_champ_id) continue;
            const w = s.width ?? s.size;
            const h = s.height ?? s.size;
            const x = s.center.x - w / 2;
            const y = s.center.y - h / 2;
            const is_option = !!champ && option_ids.has(champ.champion_id);
            if (champ) {
                card_hotspots.push(...draw_champion_card(this.ctx, manager, champ, x, y, w, h, is_option));
            }
        }

        if (!get_board_view_well(manager)) {
            const passage_bag = manager.query(["dungeon_passages"])[0];
            const passages = passage_bag?.components.dungeon_passages?.passages ?? [];
            draw_chamber_dungeon(this.ctx, sections, passages, tick);
            draw_chamber_highlights(this.ctx, sections, hover_cells, portal_cells);
        }

        for (const board of group_voronoi(sections)) {
            const corners = rect_corners(board.board_center, board.board_width, board.board_height);
            this.ctx.save();
            this.ctx.strokeStyle = "rgba(255,255,255,0.55)";
            this.ctx.lineWidth = 2;
            stroke_poly(this.ctx, corners);

            for (let i = 0; i < board.sites.length; i++) {
                const poly = voronoi_cell_polygon(i, board.sites, board.board_center, board.board_width, board.board_height);
                const section_id = board.section_ids[i];
                const is_hover = hover_cells.has(section_id);

                this.ctx.fillStyle = is_hover ? hover_fill : cell_fills[i % cell_fills.length];
                fill_poly(this.ctx, poly);
                this.ctx.strokeStyle = is_hover ? hover_stroke : "rgba(255,255,255,0.35)";
                this.ctx.lineWidth = is_hover ? 3 : 1.5;
                stroke_poly(this.ctx, poly);
            }
            this.ctx.restore();
        }

        const mouse = read_screen_mouse(manager);
        const view = manager.query(["view"]).find((v) => v.components.view?.name === "main");
        const vw = view?.components.view?.width ?? 1900;
        const vh = view?.components.view?.height ?? 900;
        if (!observed) observe_slide = null;
        if (is_entity_observation_mode(manager) && observed) {
            this.ctx.fillStyle = "rgba(8, 6, 5, 0.42)";
            this.ctx.fillRect(0, 0, vw, vh);
            const dest = observation_card_rect(manager, observed);
            const pos = next_observe_slide(observed, dest, manager);
            const option = observed.kind === "champion" && option_ids.has(observed.champion_id);
            card_hotspots.push(...draw_observed_entity_card(this.ctx, manager, observed, pos.x, pos.y, dest.w, dest.h, option, tick));
        }
        draw_card_tooltip(this.ctx, mouse.x, mouse.y, card_hotspots, vw, vh);
    }
}

let observe_slide: {
    champion_id: string;
    t: number;
    from_x: number;
    from_y: number;
} | null = null;

function next_observe_slide(
    entity: observed_entity_type,
    dest: { x: number; y: number },
    manager: entity_manager_definition,
): { x: number; y: number } {
    const key = observed_entity_key(entity);
    if (!observe_slide || observe_slide.champion_id !== key) {
        const home = observed_entity_origin(manager, entity);
        observe_slide = {
            champion_id: key,
            t: 0,
            from_x: home?.x ?? dest.x,
            from_y: home?.y ?? dest.y,
        };
    }
    observe_slide.t = Math.min(1, observe_slide.t + 0.14);
    const u = 1 - (1 - observe_slide.t) * (1 - observe_slide.t);
    return {
        x: observe_slide.from_x + (dest.x - observe_slide.from_x) * u,
        y: observe_slide.from_y + (dest.y - observe_slide.from_y) * u,
    };
}

function draw_player_boxes(ctx: CanvasRenderingContext2D, manager: entity_manager_definition): void {
    const combat = get_board_game_combat(manager);
    if (!combat) return;
    for (const player_id of Object.keys(combat.player_boxes)) {
        const box = combat.player_boxes[player_id];
        const accent = player_id === "p1" ? "#1a8cff" : "#ff3355";
        const life = combat.player_life[player_id] ?? 0;
        const max = combat.player_life_max || 20;
        ctx.save();
        ctx.fillStyle = "rgba(16, 18, 26, 0.88)";
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.fillRect(box.x, box.y, box.w, box.h);
        ctx.strokeRect(box.x, box.y, box.w, box.h);
        ctx.font = "700 16px sans-serif";
        ctx.fillStyle = accent;
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillText(player_id, box.x + 12, box.y + 10);
        ctx.font = "700 28px sans-serif";
        ctx.fillStyle = "#f4efe2";
        ctx.fillText(`${life}`, box.x + 12, box.y + 32);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(box.x + 64, box.y + 46, box.w - 78, 12);
        ctx.fillStyle = accent;
        ctx.fillRect(box.x + 64, box.y + 46, (box.w - 78) * Math.max(0, Math.min(1, life / max)), 12);
        ctx.restore();
    }
}

function draw_match_hud(ctx: CanvasRenderingContext2D, manager: entity_manager_definition): void {
    const flow = get_match_flow(manager);
    if (!flow) return;
    const combat = get_board_game_combat(manager);

    const turn = current_player_id(flow);
    const entry = flow.marker_turn_order[flow.marker_turn_index];
    const p1 = combat?.player_life.p1 ?? "-";
    const p2 = combat?.player_life.p2 ?? "-";
    const lines = [
        `p1 life ${p1}    p2 life ${p2}`,
        `phase ${flow.phase_id}  champion_round ${flow.champion_round}  player ${turn}`,
        entry
            ? `marker ${entry.champion_id}  AP ${flow.action_points}/${flow.action_points_max}  turn ${flow.marker_turn_index + 1}/${flow.marker_turn_order.length}`
            : `marker -`,
    ];
    if (combat?.winner_player_id) {
        lines.push(`${combat.winner_player_id} won!!`);
    } else if (combat?.pending_cast || combat?.pending_transfer) {
        lines.push(combat.status_text || "Choose target");
        lines.push(
            (combat.pending_cast?.option_section_ids?.length ?? 0) > 0 ? "click a highlighted chamber" : "click a highlighted champion",
        );
    } else if (flow.phase_id === "setup") {
        lines.push("press 1: start (mana drop before each marker turn)");
    } else if (flow.phase_id === "main") {
        const has_chambers = manager.query(["board_game_section"]).some((e) => e.components.board_game_section!.kind === "chamber");
        lines.push(has_chambers ? "click neighbor chamber: move (1 AP)" : "click neighbor region: move (1 AP)");
        if (has_chambers) {
            lines.push("click same-color portal chamber: travel (1 AP)");
        }
        lines.push("click mana in region: pick (1 AP, bank max 5)");
        lines.push("hand cards: open, activate, transfer or destroy mana");
    } else if (flow.phase_id === "mana_discovery") {
        const next = flow.marker_turn_order[flow.marker_turn_index];
        lines.push(next ? `mana drop (${mana_drop_count()}) then ${next.champion_id}` : "mana drop...");
    }
    if (combat?.status_text && !combat.pending_cast && !combat.winner_player_id) {
        lines.push(combat.status_text);
    }

    ctx.save();
    ctx.font = "14px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(10, 10, 520, 18 + lines.length * 18);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], 18, 16 + i * 18);
    }
    ctx.restore();
}
