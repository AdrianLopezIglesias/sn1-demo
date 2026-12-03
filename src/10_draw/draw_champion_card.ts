import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { board_game_champion_component_type } from "../01_types/components/board_game_champion_component";
import type {
    board_game_mana_color_type,
    board_game_mana_cost_type,
    board_game_status_id_type,
} from "../01_types/boardgame/board_game_combat_types";
import { board_game_mana_colors, board_game_mana_hex } from "../03_helpers/boardgame/mana_colors";
import { describe_board_game_move_effects, describe_board_game_move_target_lines } from "../03_helpers/boardgame/apply_board_game_move";
import { find_board_game_move } from "../07_data/boardgame001_moves";
import { get_match_flow } from "../03_helpers/boardgame/match_flow";
import { effective_ap, status_ap_delta } from "../03_helpers/boardgame/board_game_status";
import { champion_portrait_asset_id } from "../03_helpers/boardgame/champion_portraits";
import { get_asset_image } from "../12_assets/asset_registry";
import { write_world_mouse } from "../03_helpers/boardgame/board_camera";

export type card_hotspot_type = {
    x: number;
    y: number;
    w: number;
    h: number;
    title: string;
    body: string;
    move_id?: string;
};

let last_move_hotspots: card_hotspot_type[] = [];

export function last_champion_move_hotspots(): card_hotspot_type[] {
    return last_move_hotspots;
}

export function clear_champion_move_hotspots(): void {
    last_move_hotspots = [];
}

const pad = 10;
const chip_r = 9;
const status_blurb_by_id: Record<string, string> = {
    injured: "Less AP by this level, never below 1. Extra injury soaks later AP buffs. 65% chance to lose 1 stage on this champion's turn.",
    haste: "More AP regen by this level each turn.",
    poison: "Loses life equal to its level each turn.",
    rooted: "Cannot move.",
    slowed: "Less AP each turn.",
};

function point_in_box(px: number, py: number, x: number, y: number, w: number, h: number): boolean {
    return px >= x && px <= x + w && py >= y && py <= y + h;
}

function draw_diamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string, dim = false): void {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fillStyle = dim ? "rgba(80,80,80,0.45)" : fill;
    ctx.fill();
    ctx.strokeStyle = dim ? "rgba(20,20,20,0.5)" : "rgba(0,0,0,0.55)";
    ctx.lineWidth = 1;
    ctx.stroke();
}

function draw_mana_chip(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: board_game_mana_color_type | "any",
    count: number,
): number {
    const hex = color === "any" ? "#d8d0c4" : board_game_mana_hex[color];
    draw_diamond(ctx, x + chip_r, y + chip_r + 1, chip_r, hex, count <= 0);
    ctx.fillStyle = count <= 0 ? "rgba(200,200,200,0.55)" : "#1a1410";
    ctx.font = "700 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(count), x + chip_r, y + chip_r + 1);
    return chip_r * 2 + 4;
}

function draw_mana_row(ctx: CanvasRenderingContext2D, x: number, y: number, mana: Record<board_game_mana_color_type, number>): void {
    let cx = x;
    for (const color of board_game_mana_colors) {
        cx += draw_mana_chip(ctx, cx, y, color, mana[color] ?? 0);
    }
}

function draw_cost_row(ctx: CanvasRenderingContext2D, x: number, y: number, cost: board_game_mana_cost_type): number {
    let cx = x;
    for (const color of board_game_mana_colors) {
        const n = cost[color] ?? 0;
        if (n <= 0) continue;
        cx += draw_mana_chip(ctx, cx, y, color, n);
    }
    if ((cost.any ?? 0) > 0) {
        cx += draw_mana_chip(ctx, cx, y, "any", cost.any ?? 0);
    }
    return cx - x;
}

function status_blurb(status_id: string): string {
    return status_blurb_by_id[status_id] ?? "A status on this champion.";
}

function wrap_lines(ctx: CanvasRenderingContext2D, text: string, max_w: number): string[] {
    const words = text.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const word of words) {
        const next = cur ? `${cur} ${word}` : word;
        if (ctx.measureText(next).width > max_w && cur) {
            lines.push(cur);
            cur = word;
        } else {
            cur = next;
        }
    }
    if (cur) lines.push(cur);
    return lines;
}

function ap_line(manager: entity_manager_definition, champ: board_game_champion_component_type): string {
    const bonus = status_ap_delta(champ);
    const flow = get_match_flow(manager);
    const marker_id = flow?.active_marker_piece_id;
    if (marker_id != null) {
        const piece = manager.get(marker_id)?.components.board_game_piece;
        if (piece?.champion_id === champ.champion_id) {
            return `AP ${flow!.action_points}/${flow!.action_points_max}`;
        }
    }
    const shown = effective_ap(champ);
    return bonus === 0 ? `AP ${shown}` : `AP ${shown} (${champ.base_ap}${bonus > 0 ? "+" : ""}${bonus})`;
}

function is_active_champion(manager: entity_manager_definition, champ: board_game_champion_component_type): boolean {
    const flow = get_match_flow(manager);
    if (flow?.phase_id !== "main" || flow.active_marker_piece_id == null) return false;
    const piece = manager.get(flow.active_marker_piece_id)?.components.board_game_piece;
    return piece?.champion_id === champ.champion_id;
}

function draw_portrait_panel(
    ctx: CanvasRenderingContext2D,
    champ: board_game_champion_component_type,
    x: number,
    y: number,
    w: number,
    h: number,
    accent: string,
    active: boolean,
): void {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const asset_id = champion_portrait_asset_id(champ.champion_id, champ.name);
    const img = asset_id ? get_asset_image(asset_id) : null;
    if (img) {
        const side = Math.max(w, h);
        ctx.drawImage(img, x + (w - side) / 2, y + (h - side) / 2 - h * 0.04, side, side);
    } else {
        ctx.fillStyle = "#2a2622";
        ctx.fillRect(x, y, w, h);
    }
    ctx.restore();

    ctx.strokeStyle = active ? lighten_hex(accent, 0.35) : accent;
    ctx.lineWidth = active ? 4 : 2.5;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    if (active) {
        ctx.strokeStyle = hex_to_rgba(accent, 0.35);
        ctx.lineWidth = 7;
        ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    }
}

function lighten_hex(hex: string, amount: number): string {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length !== 6) return hex;
    const lift = (n: number) => Math.min(255, Math.round(n + (255 - n) * amount));
    const r = lift(parseInt(raw.slice(0, 2), 16));
    const g = lift(parseInt(raw.slice(2, 4), 16));
    const b = lift(parseInt(raw.slice(4, 6), 16));
    const h = (n: number) => n.toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
}

function hex_to_rgba(hex: string, a: number): string {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length !== 6) return `rgba(255,255,255,${a})`;
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
}

export function draw_champion_card(
    ctx: CanvasRenderingContext2D,
    manager: entity_manager_definition,
    champ: board_game_champion_component_type,
    x: number,
    y: number,
    w: number,
    h: number,
    is_option: boolean,
): card_hotspot_type[] {
    const dead = champ.life_points <= 0;
    const hotspots: card_hotspot_type[] = [];
    const accent = champ.player_id === "p1" ? "#1a8cff" : "#ff3355";
    const active = is_active_champion(manager, champ);

    ctx.save();
    if (active) {
        const rings: { pad: number; alpha: number; radius: number }[] = [
            { pad: 28, alpha: 0.08, radius: 22 },
            { pad: 20, alpha: 0.12, radius: 18 },
            { pad: 13, alpha: 0.18, radius: 15 },
            { pad: 7, alpha: 0.28, radius: 13 },
        ];
        for (const ring of rings) {
            ctx.fillStyle = hex_to_rgba(accent, ring.alpha);
            round_rect(ctx, x - ring.pad, y - ring.pad, w + ring.pad * 2, h + ring.pad * 2, ring.radius);
            ctx.fill();
        }
    }
    ctx.fillStyle = dead ? "rgba(28, 26, 24, 0.92)" : active ? "rgba(34, 30, 24, 0.97)" : "rgba(22, 20, 18, 0.94)";
    ctx.strokeStyle = is_option ? lighten_hex(accent, 0.4) : active ? lighten_hex(accent, 0.35) : accent;
    ctx.lineWidth = active ? 4.5 : is_option ? 3.5 : 2;
    round_rect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    const col_w = (w - pad * 3) / 2;
    const left_x = x + pad;
    const right_x = x + pad * 2 + col_w;
    const mid_x = x + w / 2;

    const left_panel_x = x + 4;
    const left_panel_y = y + 4;
    const left_panel_w = mid_x - x - 6;
    const left_panel_h = h - 8;
    draw_portrait_panel(ctx, champ, left_panel_x, left_panel_y, left_panel_w, left_panel_h, accent, active);

    const dim_h = 58;
    const dim_y = left_panel_y + left_panel_h - dim_h;
    const fade = ctx.createLinearGradient(0, dim_y - 10, 0, dim_y + dim_h);
    fade.addColorStop(0, "rgba(8, 6, 5, 0)");
    fade.addColorStop(0.22, "rgba(8, 6, 5, 0.72)");
    fade.addColorStop(1, "rgba(8, 6, 5, 0.9)");
    ctx.fillStyle = fade;
    ctx.fillRect(left_panel_x, dim_y - 10, left_panel_w, dim_h + 10);

    const bar_x = left_panel_x + 8;
    const bar_w = left_panel_w - 16;
    const bar_h = 11;
    let fy = dim_y + 6;
    const hp_t = Math.max(0, Math.min(1, champ.life_points / champ.life_points_max));
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(bar_x, fy, bar_w, bar_h);
    ctx.fillStyle = dead ? "#666666" : "#c23b3b";
    ctx.fillRect(bar_x, fy, bar_w * hp_t, bar_h);
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(bar_x, fy, bar_w, bar_h);
    ctx.font = "700 10px sans-serif";
    ctx.fillStyle = "#f4efe2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${champ.life_points}/${champ.life_points_max}`, bar_x + bar_w / 2, fy + bar_h / 2);

    fy += bar_h + 4;
    const chip_w = (chip_r * 2 + 4) * 5;
    draw_mana_row(ctx, left_panel_x + (left_panel_w - chip_w) / 2, fy, champ.mana);

    ctx.font = "700 13px sans-serif";
    ctx.fillStyle = dead ? "rgba(180,180,180,0.8)" : "#f4efe2";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(champ.name, left_panel_x + left_panel_w / 2, left_panel_y + left_panel_h - 4);

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "700 10px sans-serif";
    ctx.fillStyle = "rgba(244,239,226,0.55)";
    ctx.fillText("MOVES", right_x, y + pad);
    ctx.fillText("STATS", right_x, y + h * 0.64);

    let move_y = y + pad + 16;
    for (const move_id of champ.move_ids) {
        const move = find_board_game_move(move_id);
        if (!move) continue;
        const row_h = 16;
        if (move_y + row_h > y + h * 0.62) break;
        ctx.font = "12px sans-serif";
        ctx.fillStyle = dead ? "rgba(180,180,180,0.7)" : "#f4efe2";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        const text_cy = move_y + row_h / 2;
        ctx.fillText(move.name, right_x, text_cy);
        const name_end = right_x + ctx.measureText(move.name).width + 6;
        draw_cost_row(ctx, name_end, text_cy - chip_r - 1, move.cost);
        hotspots.push({
            x: right_x,
            y: move_y,
            w: col_w,
            h: row_h,
            title: move.name,
            body: ["TARGET:", ...describe_board_game_move_target_lines(move), "EFFECT:", describe_board_game_move_effects(move)].join(" "),
            move_id: move.move_id,
        });
        last_move_hotspots.push(hotspots[hotspots.length - 1]);
        move_y += row_h;
    }

    let stat_y = y + h * 0.64 + 16;
    ctx.font = "12px sans-serif";
    ctx.fillStyle = "#f4efe2";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(ap_line(manager, champ), right_x, stat_y);
    stat_y += 18;

    if (champ.statuses.length === 0) {
        ctx.fillStyle = "rgba(244,239,226,0.4)";
        ctx.fillText("no status", right_x, stat_y);
    } else {
        for (const status of champ.statuses) {
            const label = `${status.status_id} ${status.level}`;
            ctx.fillStyle = status_color(status.status_id);
            ctx.fillText(label, right_x, stat_y);
            const tw = ctx.measureText(label).width;
            hotspots.push({
                x: right_x,
                y: stat_y,
                w: Math.max(tw, 80),
                h: 16,
                title: `${status.status_id} ${status.level}`,
                body: status_blurb(status.status_id),
            });
            stat_y += 16;
            if (stat_y > y + h - 14) break;
        }
    }

    ctx.restore();
    return hotspots;
}

function status_color(status_id: board_game_status_id_type | string): string {
    if (status_id === "injured" || status_id === "poison") return "#ff8a7a";
    if (status_id === "haste") return "#7CFFB2";
    if (status_id === "rooted") return "#c4a574";
    if (status_id === "slowed") return "#7ec8ff";
    return "#f4efe2";
}

function round_rect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
}

export function draw_card_tooltip(
    ctx: CanvasRenderingContext2D,
    mx: number,
    my: number,
    hotspots: card_hotspot_type[],
    canvas_w: number,
    canvas_h: number,
): void {
    const hit = hotspots.find((h) => point_in_box(mx, my, h.x, h.y, h.w, h.h));
    if (!hit || hit.move_id) return;
    const max_w = 240;
    ctx.save();
    ctx.font = "12px sans-serif";
    const title = hit.title;
    const body_lines = wrap_lines(ctx, hit.body, max_w - 16);
    const box_w = max_w;
    const box_h = 28 + body_lines.length * 15;
    let tx = mx + 14;
    let ty = my + 16;
    if (tx + box_w > canvas_w - 8) tx = mx - box_w - 12;
    if (ty + box_h > canvas_h - 8) ty = my - box_h - 10;
    ctx.fillStyle = "rgba(12, 10, 8, 0.94)";
    ctx.strokeStyle = "rgba(255, 229, 160, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.fillRect(tx, ty, box_w, box_h);
    ctx.strokeRect(tx, ty, box_w, box_h);
    ctx.fillStyle = "#ffe566";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(title, tx + 8, ty + 6);
    ctx.fillStyle = "#f4efe2";
    ctx.font = "12px sans-serif";
    for (let i = 0; i < body_lines.length; i++) {
        ctx.fillText(body_lines[i], tx + 8, ty + 24 + i * 15);
    }
    ctx.restore();
}

export function read_screen_mouse(manager: entity_manager_definition): { x: number; y: number } {
    const input = manager.query(["keyboard_input"])[0]?.components.keyboard_input;
    if (!input) return { x: -1, y: -1 };
    return { x: input.mouse.x, y: input.mouse.y };
}

export function read_board_mouse(manager: entity_manager_definition): { x: number; y: number } {
    const input = manager.query(["keyboard_input"])[0]?.components.keyboard_input;
    if (!input) return { x: -1, y: -1 };
    const cam = manager.query(["keyboard_input"])[0]?.components.camera;
    if (!cam) return { x: input.mouse.x, y: input.mouse.y };
    write_world_mouse(manager, input, cam);
    return { x: input.world_mouse.x, y: input.world_mouse.y };
}
