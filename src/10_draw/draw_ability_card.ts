import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { board_game_mana_color_type, board_game_mana_cost_type } from "../01_types/boardgame/board_game_combat_types";
import type { board_game_portal_color_type } from "../01_types/boardgame/board_game_types";
import { find_board_game_move } from "../07_data/boardgame001_moves";
import { describe_board_game_move_effects, describe_board_game_move_target_lines } from "../03_helpers/boardgame/apply_board_game_move";
import { board_game_mana_colors, board_game_mana_hex } from "../03_helpers/boardgame/mana_colors";
import { draw_mana_art, draw_move_art } from "../03_helpers/boardgame/move_art";
import { draw_portal_art } from "./draw_portal_glyph";
import { activate_rect, hand_card_h, hand_card_w, mana_action_rects } from "../03_helpers/boardgame/hand_cards";
import { draw_card_shell } from "./draw_card_shell";

export type ability_card_face_opts_type = {
    read_only?: boolean;
    ready?: boolean;
    discard_ready?: boolean;
    transfer_ready?: boolean;
};

const top_dim_h = 56;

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

function draw_diamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string): void {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r, cy);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = "#14100c";
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

function draw_cost_diamonds(ctx: CanvasRenderingContext2D, x: number, y: number, cost: board_game_mana_cost_type, r: number): void {
    let cx = x;
    const step = r * 2 + 6;
    for (const color of board_game_mana_colors) {
        const n = cost[color] ?? 0;
        if (n <= 0) continue;
        draw_diamond(ctx, cx + r, y + r, r, board_game_mana_hex[color]);
        ctx.fillStyle = "#f4efe2";
        ctx.font = "700 12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(n), cx + r, y + r);
        cx += step;
    }
    if ((cost.any ?? 0) > 0) {
        draw_diamond(ctx, cx + r, y + r, r, "#d8d0c4");
        ctx.fillStyle = "#1a1410";
        ctx.font = "700 12px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(cost.any), cx + r, y + r);
    }
}

function draw_action_button(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    ready: boolean,
): void {
    ctx.fillStyle = ready ? "#e8e0c8" : "#46423c";
    ctx.strokeStyle = ready ? "#281810" : "#201814";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 6, y);
    ctx.arcTo(x + w, y, x + w, y + h, 6);
    ctx.arcTo(x + w, y + h, x, y + h, 6);
    ctx.arcTo(x, y + h, x, y, 6);
    ctx.arcTo(x, y, x + w, y, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ready ? "#1a1410" : "#9a9690";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ready ? label : "Not ready", x + w / 2, y + h / 2);
}

function draw_top_dim(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
    const fade = ctx.createLinearGradient(0, y, 0, y + top_dim_h + 18);
    fade.addColorStop(0, "rgba(0, 0, 0, 0.82)");
    fade.addColorStop(0.7, "rgba(0, 0, 0, 0.62)");
    fade.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = fade;
    ctx.fillRect(x, y, w, top_dim_h + 18);
}

function draw_ability_shell(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    draw_card_shell(ctx, x, y, w, h, {
        fill: "#2a221c",
        stroke: "#c8b89a",
        lineWidth: 2,
        radius: 12,
    });
}

export function draw_move_ability_card(
    ctx: CanvasRenderingContext2D,
    move_id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    opts: ability_card_face_opts_type = {},
): void {
    const move = find_board_game_move(move_id);
    const read_only = opts.read_only === true;
    draw_ability_shell(ctx, x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 2, w - 4, h - 4);
    ctx.clip();
    draw_move_art(ctx, move_id, x + 2, y + 2, w - 4, h - 4);
    draw_top_dim(ctx, x, y, w);
    ctx.fillStyle = "#f4efe2";
    ctx.font = "700 15px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(move?.name ?? "Move", x + 12, y + 8);
    if (move) {
        draw_cost_diamonds(ctx, x + 12, y + 28, move.cost, 8);
        const body_y = y + h - (read_only ? 108 : 128);
        const fade = ctx.createLinearGradient(0, body_y - 24, 0, h + y);
        fade.addColorStop(0, "rgba(0, 0, 0, 0)");
        fade.addColorStop(0.2, "rgba(0, 0, 0, 0.62)");
        fade.addColorStop(1, "rgba(0, 0, 0, 0.84)");
        ctx.fillStyle = fade;
        ctx.fillRect(x, body_y - 24, w, h - (body_y - 24 - y));
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        const effect_lines = wrap_lines(ctx, describe_board_game_move_effects(move), w - 24);
        let ly = body_y;
        ctx.fillStyle = "#ffe566";
        ctx.font = "700 11px sans-serif";
        ctx.fillText("TARGET:", x + 12, ly);
        ly += 14;
        ctx.fillStyle = "#e8e0c8";
        ctx.font = "12px sans-serif";
        for (const line of describe_board_game_move_target_lines(move)) {
            ctx.fillText(line, x + 12, ly);
            ly += 14;
        }
        ly += 4;
        ctx.fillStyle = "#ffe566";
        ctx.font = "700 11px sans-serif";
        ctx.fillText("EFFECT:", x + 12, ly);
        ly += 14;
        ctx.fillStyle = "#e8e0c8";
        ctx.font = "12px sans-serif";
        for (const line of effect_lines.slice(0, 3)) {
            ctx.fillText(line, x + 12, ly);
            ly += 14;
        }
    }
    ctx.restore();
    if (!read_only) {
        const act = activate_rect({ x, y, w, h });
        draw_action_button(ctx, act.x, act.y, act.w, act.h, "Activate", opts.ready === true);
    }
}

export function draw_mana_ability_card(
    ctx: CanvasRenderingContext2D,
    color: board_game_mana_color_type,
    x: number,
    y: number,
    w: number,
    h: number,
    opts: ability_card_face_opts_type = {},
): void {
    const titles: Record<board_game_mana_color_type, string> = {
        red: "Red Mana",
        green: "Green Mana",
        blue: "Blue Mana",
        yellow: "Yellow Mana",
        purple: "Purple Mana",
    };
    draw_ability_shell(ctx, x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 2, w - 4, h - 4);
    ctx.clip();
    draw_mana_art(ctx, color, x + 2, y + 2, w - 4, h - 4);
    ctx.restore();
    draw_top_dim(ctx, x, y, w);
    ctx.fillStyle = "#f4efe2";
    ctx.font = "700 15px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(titles[color], x + 12, y + 14);
    if (opts.read_only) return;
    const actions = mana_action_rects({ x, y, w, h });
    draw_action_button(
        ctx,
        actions.discard.x,
        actions.discard.y,
        actions.discard.w,
        actions.discard.h,
        "Discard",
        opts.discard_ready === true,
    );
    draw_action_button(
        ctx,
        actions.transfer.x,
        actions.transfer.y,
        actions.transfer.w,
        actions.transfer.h,
        "Transfer",
        opts.transfer_ready === true,
    );
}

export function draw_key_item_card(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
    draw_ability_shell(ctx, x, y, w, h);
    ctx.fillStyle = "#3a2e14";
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    draw_top_dim(ctx, x, y, w);
    ctx.fillStyle = "#ffe566";
    ctx.font = "700 15px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("Gold Key", x + 12, y + 14);
    const cx = x + w / 2;
    const cy = y + h * 0.52;
    ctx.fillStyle = "#e6c21a";
    ctx.beginPath();
    ctx.arc(cx, cy - 22, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a2e14";
    ctx.beginPath();
    ctx.arc(cx, cy - 22, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e6c21a";
    ctx.fillRect(cx - 6, cy - 8, 12, 36);
    ctx.fillRect(cx + 2, cy + 10, 14, 8);
    ctx.fillRect(cx + 2, cy + 22, 10, 8);
    ctx.fillStyle = "#e8e0c8";
    ctx.font = "12px sans-serif";
    ctx.fillText("Opens gold doors", x + 12, y + h - 36);
}

const portal_title: Record<board_game_portal_color_type, string> = {
    red: "Red Portal",
    blue: "Blue Portal",
    green: "Green Portal",
    yellow: "Yellow Portal",
};

export function draw_portal_ability_card(
    ctx: CanvasRenderingContext2D,
    color: board_game_portal_color_type,
    dests: string[],
    x: number,
    y: number,
    w: number,
    h: number,
    tick = 0,
): void {
    draw_ability_shell(ctx, x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 2, w - 4, h - 4);
    ctx.clip();
    draw_portal_art(ctx, color, x + 2, y + 2, w - 4, h - 4, tick);
    draw_top_dim(ctx, x, y, w);
    ctx.fillStyle = "#f4efe2";
    ctx.font = "700 15px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(portal_title[color], x + 12, y + 14);
    const body_y = y + h - 108;
    const fade = ctx.createLinearGradient(0, body_y - 24, 0, h + y);
    fade.addColorStop(0, "rgba(0, 0, 0, 0)");
    fade.addColorStop(0.2, "rgba(0, 0, 0, 0.62)");
    fade.addColorStop(1, "rgba(0, 0, 0, 0.84)");
    ctx.fillStyle = fade;
    ctx.fillRect(x, body_y - 24, w, h - (body_y - 24 - y));
    let ly = body_y;
    ctx.fillStyle = "#ffe566";
    ctx.font = "700 11px sans-serif";
    ctx.fillText("DESTINATIONS", x + 12, ly);
    ly += 14;
    ctx.fillStyle = "#e8e0c8";
    ctx.font = "12px sans-serif";
    if (dests.length === 0) {
        ctx.fillText("No linked rooms.", x + 12, ly);
    }
    for (const dest of dests.slice(0, 4)) {
        ctx.fillText(dest.replace("room_", "Room "), x + 12, ly);
        ly += 14;
    }
    ctx.restore();
}

export function draw_read_only_move_preview(
    ctx: CanvasRenderingContext2D,
    _manager: entity_manager_definition,
    move_id: string,
    canvas_w: number,
    canvas_h: number,
    mx: number,
    my: number,
): void {
    const w = hand_card_w;
    const h = hand_card_h;
    const gap = 16;
    let x = mx + gap;
    let y = my + gap;
    if (x + w > canvas_w - 8) x = mx - w - gap;
    if (y + h > canvas_h - 8) y = my - h - gap;
    if (x < 8) x = 8;
    if (y < 8) y = 8;
    draw_move_ability_card(ctx, move_id, x, y, w, h, { read_only: true });
}
