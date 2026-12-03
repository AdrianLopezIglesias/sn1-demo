import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { get_event_queue } from "../dispatch/queue_helpers";
import { enqueue_registered_event } from "../../06_events/event_registry";
import { exit_room_cards } from "./explore_cards";
import { find_explorer_marker, get_selected_section_id } from "./explore_session";

export function begin_explore_room_card_swap(manager: entity_manager_definition, next_section_id: string | null): void {
    const selected = get_selected_section_id(manager);
    const here = find_explorer_marker(manager)?.components.board_game_piece?.section_id ?? null;
    const shown = selected ?? here;
    const next = next_section_id ?? here;
    if (shown === next) return;
    exit_room_cards(manager);
    const events = get_event_queue(manager);
    if (!events) return;
    enqueue_registered_event(events, { type: "explore_room_cards_swap" });
}
