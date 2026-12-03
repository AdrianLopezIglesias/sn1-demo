import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { explore_observed_feature_type } from "../../01_types/explore/explore_observed_feature";
import { get_explore_session } from "./explore_session";
import { is_room_visible } from "./explore_reveal";
import { find_view_by_name } from "../view/view_helpers";
import { hand_card_h, hand_card_w } from "./hand_cards";

export const explore_feature_radius = 16;

export function get_observed_feature(manager: entity_manager_definition): explore_observed_feature_type | null {
    return get_explore_session(manager)?.observed_feature ?? null;
}

export function set_observed_feature(manager: entity_manager_definition, feature: explore_observed_feature_type | null): void {
    const session = get_explore_session(manager);
    if (!session) return;
    session.observed_feature = feature;
}

export function explore_feature_card_rect(manager: entity_manager_definition): { x: number; y: number; w: number; h: number } {
    const view = find_view_by_name(manager, "map")?.components.view;
    const vw = view?.width ?? 1900;
    const vh = view?.height ?? 900;
    const w = hand_card_w;
    const h = hand_card_h;
    return {
        x: Math.round((vw - w) / 2),
        y: Math.round((vh - h) / 2),
        w,
        h,
    };
}

export function point_in_explore_feature_card(manager: entity_manager_definition, x: number, y: number): boolean {
    const r = explore_feature_card_rect(manager);
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function pick_explore_feature_at(manager: entity_manager_definition, x: number, y: number): explore_observed_feature_type | null {
    let best: { feature: explore_observed_feature_type; d: number } | null = null;
    for (const e of manager.query(["explore_feature", "location"])) {
        const feature = e.components.explore_feature!;
        if (!is_room_visible(manager, feature.section_id)) continue;
        const loc = e.components.location!;
        const d = Math.hypot(x - loc.x.value, y - loc.y.value);
        if (d > feature.radius + 6) continue;
        if (!best || d < best.d) {
            best = {
                feature: { kind: feature.kind, section_id: feature.section_id },
                d,
            };
        }
    }
    return best?.feature ?? null;
}

export function pick_explore_item_at(manager: entity_manager_definition, x: number, y: number, section_id?: string): number | null {
    let best: { id: number; d: number } | null = null;
    for (const e of manager.query(["board_game_piece", "explore_item", "location"])) {
        const piece = e.components.board_game_piece!;
        const item = e.components.explore_item!;
        if (piece.piece_type !== "explore_item" || item.stowed) continue;
        if (section_id && piece.section_id !== section_id) continue;
        if (!is_room_visible(manager, piece.section_id)) continue;
        const loc = e.components.location!;
        const d = Math.hypot(x - loc.x.value, y - loc.y.value);
        if (d > piece.radius + 6) continue;
        if (!best || d < best.d) best = { id: e.id, d };
    }
    return best?.id ?? null;
}
