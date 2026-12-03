import type { entity_type } from "../../01_types/entity";
import type { explore_observed_feature_type } from "../../01_types/explore/explore_observed_feature";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type {
    hand_card_band_type,
    hand_card_component_type,
    hand_card_kind_type,
    hand_card_layout_type,
} from "../../01_types/components/hand_card_component";
import { find_challenge, find_fountain } from "./explore_challenge";
import { get_observed_feature } from "./explore_feature";
import { find_explorer_inventory, find_explorer_marker, get_selected_section_id, set_selected_section_id } from "./explore_session";
import { card_band, hand_card_entities, live_hand_cards, unfocus_hand } from "./hand_cards";
import { explore_stat_ids } from "../../01_types/explore/explore_stat_id";
import type { explore_stat_id_type } from "../../01_types/explore/explore_stat_id";

export type explore_card_spec_type = {
    kind: hand_card_kind_type;
    band: hand_card_band_type;
    layout: hand_card_layout_type;
    explore_piece_id: number | null;
    explore_section_id: string | null;
    explore_stat_id?: explore_stat_id_type | null;
};

export function is_room_card_band(band: hand_card_band_type): boolean {
    return band === "room" || band === "selected_room";
}

export function exit_room_cards(manager: entity_manager_definition): void {
    for (const e of hand_card_entities(manager)) {
        const card = e.components.hand_card!;
        if (!is_room_card_band(card_band(card))) continue;
        if (card.anchor === "discard" || card.anchor === "exit") continue;
        card.is_focused = false;
        card.anchor = "exit";
    }
}

export function can_reuse_explore_item_card(card: hand_card_component_type, spec: explore_card_spec_type): boolean {
    if (spec.kind !== "item" || card.kind !== "item") return false;
    if (spec.explore_piece_id == null || card.explore_piece_id !== spec.explore_piece_id) {
        return false;
    }
    const from = card_band(card);
    if (from === spec.band) return true;
    return from === "bag" || spec.band === "bag";
}

function push_room_specs(
    specs: explore_card_spec_type[],
    manager: entity_manager_definition,
    section_id: string,
    band: hand_card_band_type,
    layout: hand_card_layout_type,
): void {
    if (find_fountain(manager, section_id)) {
        specs.push({
            kind: "fountain",
            band,
            layout,
            explore_piece_id: null,
            explore_section_id: section_id,
        });
    }
    if (find_challenge(manager, section_id)) {
        specs.push({
            kind: "toll",
            band,
            layout,
            explore_piece_id: null,
            explore_section_id: section_id,
        });
    }
    for (const e of manager.query(["board_game_piece", "explore_item"])) {
        const piece = e.components.board_game_piece!;
        const item = e.components.explore_item!;
        if (item.stowed || piece.section_id !== section_id) continue;
        specs.push({
            kind: "item",
            band,
            layout,
            explore_piece_id: e.id,
            explore_section_id: section_id,
        });
    }
}

export function desired_explore_card_specs(manager: entity_manager_definition): explore_card_spec_type[] {
    const specs: explore_card_spec_type[] = explore_stat_ids.map((stat_id) => ({
        kind: "status" as const,
        band: "status" as const,
        layout: "vertical" as const,
        explore_piece_id: null,
        explore_section_id: null,
        explore_stat_id: stat_id,
    }));
    const here_id = find_explorer_marker(manager)?.components.board_game_piece?.section_id;
    const selected_id = get_selected_section_id(manager) ?? here_id;
    if (selected_id) {
        push_room_specs(specs, manager, selected_id, "selected_room", "vertical");
    }
    const items = find_explorer_inventory(manager)?.items ?? [];
    for (const item of items) {
        specs.push({
            kind: "item",
            band: "bag",
            layout: "vertical",
            explore_piece_id: item.piece_id,
            explore_section_id: null,
        });
    }
    return specs;
}

export function explore_card_spec_key(spec: explore_card_spec_type): string {
    return `${spec.kind}:${spec.band}:${spec.explore_piece_id ?? ""}:${spec.explore_section_id ?? ""}:${spec.explore_stat_id ?? ""}`;
}

export function retarget_explore_item_card(
    manager: entity_manager_definition,
    piece_id: number,
    band: hand_card_band_type,
    layout: hand_card_layout_type,
    section_id: string | null,
): void {
    for (const e of hand_card_entities(manager)) {
        const card = e.components.hand_card!;
        if (card.kind !== "item" || card.explore_piece_id !== piece_id) continue;
        card.band = band;
        card.layout = layout;
        card.explore_section_id = section_id;
        card.anchor = "hand";
        card.is_focused = false;
    }
}

export function show_explore_room_cards(manager: entity_manager_definition, section_id: string): void {
    set_selected_section_id(manager, section_id);
}

export function find_explore_hand_card(
    manager: entity_manager_definition,
    feature: explore_observed_feature_type,
): entity_type | undefined {
    return live_hand_cards(manager).find((e) => {
        const card = e.components.hand_card!;
        if (feature.kind === "item") {
            return card.kind === "item" && card.explore_piece_id === feature.piece_id;
        }
        if (feature.kind === "fountain" || feature.kind === "toll") {
            return card.kind === feature.kind && card.explore_section_id === feature.section_id;
        }
        if (feature.kind === "room") {
            return card.kind === "room" && card.explore_section_id === feature.section_id;
        }
        return false;
    });
}

export function inspect_explore_hand_card(manager: entity_manager_definition, entity: entity_type): void {
    unfocus_hand(manager);
    const card = entity.components.hand_card!;
    card.anchor = "inspect";
    card.is_focused = true;
    card.stack_index = 1000;
}

export function apply_observed_explore_inspect(manager: entity_manager_definition): boolean {
    const feature = get_observed_feature(manager);
    if (!feature || feature.kind === "room") return false;
    const card = find_explore_hand_card(manager, feature);
    if (!card) return false;
    if (card.components.hand_card!.anchor === "inspect") return true;
    inspect_explore_hand_card(manager, card);
    return true;
}
