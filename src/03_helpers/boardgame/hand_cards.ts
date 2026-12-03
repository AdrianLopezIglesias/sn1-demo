import type { entity_type } from "../../01_types/entity";
import type { hand_card_band_type, hand_card_component_type, hand_card_layout_type } from "../../01_types/components/hand_card_component";
import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { board_game_key_id_type } from "../../01_types/boardgame/dungeon_door_types";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { find_view_by_name } from "../view/view_helpers";
import { find_board_game_move } from "../../07_data/boardgame001_moves";
import { board_game_move_has_targets } from "./resolve_board_game_target";
import { board_game_mana_colors } from "./mana_colors";
import { board_game_mana_held, can_pay_board_game_mana, champion_mana_cap } from "./mana_cost";
import { champions_on_same_section, find_champion, get_board_game_combat, is_board_game_frozen } from "./get_board_game_combat";
import { active_champion } from "./action_panel";
import { get_match_flow } from "./match_flow";
import { cinema_stage_right } from "../dispatch/cinema_stage";

export const hand_card_w = 176;
export const hand_card_h = 236;
export const hand_focus_w = 360;
export const hand_focus_h = 480;
export const hand_fan_radius = 820;
export const hand_activate_h = 34;

export type hand_card_spec_type = {
    kind: hand_card_component_type["kind"];
    move_id: string | null;
    mana_color: board_game_mana_color_type | null;
    item_id: board_game_key_id_type | null;
};

export type rect_type = { x: number; y: number; w: number; h: number };

export function view_size(manager: entity_manager_definition): { w: number; h: number } {
    const view = find_view_by_name(manager, "map")?.components.view ?? find_view_by_name(manager, "main")?.components.view;
    return {
        w: view?.width ?? 1900,
        h: view?.height ?? 900,
    };
}

export function hand_card_entities(manager: entity_manager_definition): entity_type[] {
    return manager.query(["hand_card", "location", "size"]);
}

export function is_departing_card(card: hand_card_component_type): boolean {
    return card.anchor === "discard" || card.anchor === "exit";
}

export function live_hand_cards(manager: entity_manager_definition): entity_type[] {
    return hand_card_entities(manager).filter((e) => !is_departing_card(e.components.hand_card!));
}

export function focused_hand_card(manager: entity_manager_definition): entity_type | undefined {
    return live_hand_cards(manager).find((e) => e.components.hand_card!.is_focused);
}

export function card_spec_key(
    kind: string,
    move_id: string | null,
    mana_color: board_game_mana_color_type | null,
    item_id?: board_game_key_id_type | null,
    explore_piece_id?: number | null,
    band?: string | null,
    explore_section_id?: string | null,
): string {
    return `${kind}:${move_id ?? ""}:${mana_color ?? ""}:${item_id ?? ""}:${explore_piece_id ?? ""}:${band ?? ""}:${explore_section_id ?? ""}`;
}

export function card_layout_size(layout?: hand_card_layout_type): { w: number; h: number } {
    if (layout === "horizontal") return { w: hand_card_h, h: hand_card_w };
    return { w: hand_card_w, h: hand_card_h };
}

export function card_band(card: hand_card_component_type): hand_card_band_type {
    return card.band ?? "bag";
}

export function live_cards_in_band(manager: entity_manager_definition, band: hand_card_band_type): entity_type[] {
    return live_hand_cards(manager).filter((e) => card_band(e.components.hand_card!) === band);
}

export function offscreen_spawn_pose(
    manager: entity_manager_definition,
    band?: hand_card_band_type,
    layout?: hand_card_layout_type,
): {
    x: number;
    y: number;
} {
    const { w, h } = view_size(manager);
    const size = card_layout_size(layout);
    if (band === "room" || band === "selected_room") {
        return { x: w + 80, y: h / 2 - size.h / 2 };
    }
    if (band === "status") {
        return { x: -size.w - 80, y: h - 16 - size.h };
    }
    return {
        x: w / 2 - size.w / 2,
        y: h + 80,
    };
}

export function exit_card_pose(
    manager: entity_manager_definition,
    band?: hand_card_band_type,
    layout?: hand_card_layout_type,
): card_pose_type {
    const { w, h } = view_size(manager);
    const size = card_layout_size(layout);
    if (band === "room" || band === "selected_room") {
        return {
            cx: w + size.w + 160,
            cy: h / 2,
            w: size.w,
            h: size.h,
            angle: 0,
        };
    }
    if (band === "status") {
        return {
            cx: -size.w - 160,
            cy: h - 16 - size.h / 2,
            w: size.w,
            h: size.h,
            angle: 0,
        };
    }
    return {
        cx: w / 2,
        cy: h + 280,
        w: size.w,
        h: size.h,
        angle: 0,
    };
}

export function center_card_pose(manager: entity_manager_definition, layout?: hand_card_layout_type): card_pose_type {
    const { w, h } = view_size(manager);
    const size = card_layout_size(layout);
    return {
        cx: w / 2,
        cy: h / 2,
        w: size.w,
        h: size.h,
        angle: 0,
    };
}

function side_grid_card_pose(
    manager: entity_manager_definition,
    slot_index: number,
    count: number,
    layout: hand_card_layout_type | undefined,
    side: "left" | "right",
): card_pose_type {
    const { w, h } = view_size(manager);
    const size = card_layout_size(layout ?? "vertical");
    const gap = 8;
    const cols = 3;
    const rows = Math.max(1, Math.ceil(Math.max(1, count) / cols));
    const col = slot_index % cols;
    const row = Math.floor(slot_index / cols);
    const grid_w = cols * size.w + (cols - 1) * gap;
    const grid_h = rows * size.h + (rows - 1) * gap;
    const left = side === "right" ? w - 16 - grid_w : 16;
    const top = Math.max(16, (h - grid_h) / 2);
    return {
        cx: left + col * (size.w + gap) + size.w / 2,
        cy: top + row * (size.h + gap) + size.h / 2,
        w: size.w,
        h: size.h,
        angle: 0,
    };
}

export function status_card_pose(
    manager: entity_manager_definition,
    slot_index = 0,
    count = 1,
    layout?: hand_card_layout_type,
): card_pose_type {
    return side_grid_card_pose(manager, slot_index, count, layout, "left");
}

export function cast_cinema_card_pose(manager: entity_manager_definition): card_pose_type {
    const stage = cinema_stage_right(manager);
    return {
        cx: stage.x,
        cy: stage.y,
        w: hand_card_w,
        h: hand_card_h,
        angle: 0,
    };
}

export function target_card_pose(manager: entity_manager_definition, card: hand_card_component_type, live_count: number): card_pose_type {
    const band = card_band(card);
    if (card.anchor === "exit") return exit_card_pose(manager, band, card.layout);
    if (card.anchor === "inspect") return center_card_pose(manager, card.layout);
    if (card.anchor === "discard") return center_card_pose(manager, card.layout);
    if (card.anchor === "cast") {
        const combat = get_board_game_combat(manager);
        if (combat?.pending_cast) return center_card_pose(manager, card.layout);
        return cast_cinema_card_pose(manager);
    }
    if (band === "status") {
        return status_card_pose(manager, card.slot_index, Math.max(1, live_cards_in_band(manager, band).length), card.layout);
    }
    if (band === "selected_room") {
        return rest_selected_room_card_pose(manager, card.slot_index, Math.max(1, live_cards_in_band(manager, band).length), card.layout);
    }
    if (band === "room") {
        return rest_room_card_pose(manager, card.slot_index, Math.max(1, live_cards_in_band(manager, band).length), card.layout);
    }
    void live_count;
    return rest_card_pose(manager, card.slot_index, Math.max(1, live_cards_in_band(manager, "bag").length), card.layout);
}

export function desired_hand_specs(manager: entity_manager_definition): hand_card_spec_type[] {
    const champ = active_champion(manager);
    const flow = get_match_flow(manager);
    if (!champ || flow?.phase_id !== "main") return [];
    const specs: hand_card_spec_type[] = champ.move_ids.map((move_id) => ({
        kind: "move" as const,
        move_id,
        mana_color: null,
        item_id: null,
    }));
    for (const color of board_game_mana_colors) {
        const n = champ.mana[color] ?? 0;
        for (let i = 0; i < n; i++) {
            specs.push({
                kind: "mana",
                move_id: null,
                mana_color: color,
                item_id: null,
            });
        }
    }
    for (const key_id of champ.keys) {
        specs.push({
            kind: "item",
            move_id: null,
            mana_color: null,
            item_id: key_id,
        });
    }
    return specs;
}

export type card_pose_type = {
    cx: number;
    cy: number;
    w: number;
    h: number;
    angle: number;
};

export function fan_angle(slot_index: number, count: number, card_w = hand_card_w): number {
    if (count <= 1) return 0;
    const overlap = 80;
    const chord = Math.max(48, card_w - overlap);
    const step_from_overlap = 2 * Math.asin(Math.min(0.95, chord / (2 * hand_fan_radius)));
    const step = Math.min(step_from_overlap, 0.5 / (count - 1));
    const total = step * (count - 1);
    return -total / 2 + slot_index * step;
}

export function rest_card_pose(
    manager: entity_manager_definition,
    slot_index: number,
    count: number,
    layout?: hand_card_layout_type,
): card_pose_type {
    const { w, h } = view_size(manager);
    const size = card_layout_size(layout);
    const angle = fan_angle(slot_index, count, size.w);
    const pivot_x = w / 2;
    const pivot_y = h - 16 - size.h / 2 + hand_fan_radius;
    return {
        cx: pivot_x + Math.sin(angle) * hand_fan_radius,
        cy: pivot_y - Math.cos(angle) * hand_fan_radius,
        w: size.w,
        h: size.h,
        angle,
    };
}

export function rest_room_card_pose(
    manager: entity_manager_definition,
    slot_index: number,
    count: number,
    layout?: hand_card_layout_type,
): card_pose_type {
    const { w } = view_size(manager);
    const size = card_layout_size(layout ?? "vertical");
    const angle = fan_angle(slot_index, count, size.w);
    const pivot_x = w / 2;
    const pivot_y = 16 + size.h / 2 - hand_fan_radius;
    return {
        cx: pivot_x + Math.sin(angle) * hand_fan_radius,
        cy: pivot_y + Math.cos(angle) * hand_fan_radius,
        w: size.w,
        h: size.h,
        angle,
    };
}

export function rest_selected_room_card_pose(
    manager: entity_manager_definition,
    slot_index: number,
    count: number,
    layout?: hand_card_layout_type,
): card_pose_type {
    return side_grid_card_pose(manager, slot_index, count, layout ?? "vertical", "right");
}

export function rest_card_rect(manager: entity_manager_definition, slot_index: number, count: number): rect_type {
    const pose = rest_card_pose(manager, slot_index, count);
    return {
        x: pose.cx - pose.w / 2,
        y: pose.cy - pose.h / 2,
        w: pose.w,
        h: pose.h,
    };
}

export function focus_card_rect(manager: entity_manager_definition): rect_type {
    const { w, h } = view_size(manager);
    return {
        x: (w - hand_focus_w) / 2,
        y: (h - hand_focus_h) / 2,
        w: hand_focus_w,
        h: hand_focus_h,
    };
}

export function end_turn_rect(manager: entity_manager_definition): rect_type {
    const { w, h } = view_size(manager);
    return { x: w - 148, y: h - 52, w: 132, h: 36 };
}

export function card_screen_rect(entity: entity_type): rect_type {
    const loc = entity.components.location!;
    const size = entity.components.size!;
    return {
        x: loc.x.value,
        y: loc.y.value,
        w: size.width,
        h: size.height,
    };
}

export function point_in_rect(x: number, y: number, rect: rect_type): boolean {
    return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function card_draw_angle(entity: entity_type): number {
    return entity.components.hand_card!.angle;
}

export function screen_to_card_local(entity: entity_type, sx: number, sy: number): { x: number; y: number } {
    const rect = card_screen_rect(entity);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const angle = card_draw_angle(entity);
    const dx = sx - cx;
    const dy = sy - cy;
    const c = Math.cos(-angle);
    const s = Math.sin(-angle);
    return {
        x: dx * c - dy * s + rect.w / 2,
        y: dx * s + dy * c + rect.h / 2,
    };
}

export function point_in_card(entity: entity_type, sx: number, sy: number): boolean {
    const local = screen_to_card_local(entity, sx, sy);
    const size = entity.components.size!;
    return local.x >= 0 && local.x <= size.width && local.y >= 0 && local.y <= size.height;
}

export function activate_rect(card_rect: rect_type): rect_type {
    return {
        x: card_rect.x + 12,
        y: card_rect.y + card_rect.h - 12 - hand_activate_h,
        w: card_rect.w - 24,
        h: hand_activate_h,
    };
}

export function mana_action_rects(card_rect: rect_type): { discard: rect_type; transfer: rect_type } {
    const y = card_rect.y + card_rect.h - 12 - hand_activate_h;
    const gap = 8;
    const w = (card_rect.w - 24 - gap) / 2;
    return {
        discard: { x: card_rect.x + 12, y, w, h: hand_activate_h },
        transfer: { x: card_rect.x + 12 + w + gap, y, w, h: hand_activate_h },
    };
}

export function hit_hand_card_at(manager: entity_manager_definition, x: number, y: number): entity_type | null {
    const hits = live_hand_cards(manager).filter((e) => point_in_card(e, x, y));
    if (hits.length === 0) return null;
    hits.sort((a, b) => a.components.hand_card!.stack_index - b.components.hand_card!.stack_index);
    const focused = hits.find((e) => e.components.hand_card!.is_focused);
    return focused ?? hits[hits.length - 1];
}

export function is_hand_ui_blocking(manager: entity_manager_definition, x: number, y: number): boolean {
    if (focused_hand_card(manager)) return true;
    if (hit_hand_card_at(manager, x, y)) return true;
    return point_in_rect(x, y, end_turn_rect(manager));
}

export function transfer_targets(manager: entity_manager_definition, champion_id: string) {
    const cap = champion_mana_cap();
    return champions_on_same_section(manager, champion_id).filter((champ) => board_game_mana_held(champ.mana) < cap);
}

export function hand_card_ready(manager: entity_manager_definition, card: hand_card_component_type): boolean {
    const champ = find_champion(manager, card.champion_id);
    const combat = get_board_game_combat(manager);
    const flow = get_match_flow(manager);
    if (!champ || !combat || !flow) return false;
    if (is_board_game_frozen(manager)) return false;
    if (card.kind === "move") {
        if (!card.move_id) return false;
        const move = find_board_game_move(card.move_id);
        return (
            !!move &&
            flow.action_points > 0 &&
            can_pay_board_game_mana(champ.mana, move.cost) &&
            board_game_move_has_targets(manager, champ, move.target, move.range, move.require_mana_color)
        );
    }
    return false;
}

export function mana_discard_ready(manager: entity_manager_definition, card: hand_card_component_type): boolean {
    const champ = find_champion(manager, card.champion_id);
    const flow = get_match_flow(manager);
    if (!champ || !flow || !card.mana_color) return false;
    if (is_board_game_frozen(manager)) return false;
    if (flow.action_points <= 0) return false;
    return (champ.mana[card.mana_color] ?? 0) > 0;
}

export function mana_transfer_ready(manager: entity_manager_definition, card: hand_card_component_type): boolean {
    if (!mana_discard_ready(manager, card)) return false;
    return transfer_targets(manager, card.champion_id).length > 0;
}

export function unfocus_hand(manager: entity_manager_definition): void {
    for (const e of live_hand_cards(manager)) {
        const card = e.components.hand_card!;
        card.is_focused = false;
        if (card.anchor === "inspect") card.anchor = "hand";
    }
}
