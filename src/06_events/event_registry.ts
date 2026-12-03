import type { event_handler_type } from "./event_handler";
import type { event_kind_type } from "../01_types/components/event_queue_component";
import type { event_queue_component_type } from "../01_types/components/event_queue_component";
import { enqueue_event } from "../03_helpers/dispatch/queue_helpers";
import { unit_died_event } from "./unit_died_event";
import { mana_picked_event } from "./mana_picked_event";
import { ability_cast_started_event } from "./ability_cast_started_event";
import { ability_effect_started_event } from "./ability_effect_started_event";
import { player_damaged_event } from "./player_damaged_event";
import { champion_damaged_event } from "./champion_damaged_event";
import { champion_killed_event } from "./champion_killed_event";
import { harvest_started_event } from "./harvest_started_event";
import { mana_chip_spawned_event } from "./mana_chip_spawned_event";
import { word_resolve_started_event } from "./word_resolve_started_event";
import { word_reveal_started_event } from "./word_reveal_started_event";
import { choose_target_started_event } from "./choose_target_started_event";
import { marker_turn_ended_event } from "./marker_turn_ended_event";
import { marker_turn_started_event } from "./marker_turn_started_event";
import { message_prompt_event } from "./message_prompt_event";
import { ability_power_roll_event } from "./ability_power_roll_event";
import { ability_power_resolved_event } from "./ability_power_resolved_event";
import { explore_room_cards_swap_event } from "./explore_room_cards_swap_event";
import { character_entered_room_event } from "./character_entered_room_event";
import { knowledge_requested_event } from "./knowledge_requested_event";
import { knowledge_given_event } from "./knowledge_given_event";

export function resolve_event_lock(type: string, payload?: Record<string, unknown>): { kind: event_kind_type; attention_ticks: number } {
    const handlers = event_registry[type] ?? [];
    const kind = handlers.find((handler) => handler.kind)?.kind ?? "immediate";
    let attention_ticks = 0;
    for (const handler of handlers) {
        if (handler.attention_ticks == null) continue;
        attention_ticks = typeof handler.attention_ticks === "function" ? handler.attention_ticks(payload) : handler.attention_ticks;
        break;
    }
    return { kind, attention_ticks };
}

export function enqueue_registered_event(
    queue: event_queue_component_type,
    event: { type: string; payload?: Record<string, unknown> },
): void {
    const lock = resolve_event_lock(event.type, event.payload);
    enqueue_event(queue, {
        type: event.type,
        payload: event.payload,
        kind: lock.kind,
        attention_ticks: lock.attention_ticks,
    });
}

export function is_cinema_event_type(type: string): boolean {
    return event_registry[type]?.some((handler) => handler.cinema === true) ?? false;
}

export function is_cinema_active(queue: { active_event: { type: string } | null; events: { type: string }[] }): boolean {
    const active = queue.active_event?.type;
    if (active && is_cinema_event_type(active)) return true;
    return queue.events.some((event) => is_cinema_event_type(event.type));
}

export const event_registry: Record<string, event_handler_type[]> = {
    unit_died: [unit_died_event],
    mana_picked: [mana_picked_event],
    ability_cast_started: [ability_cast_started_event],
    ability_effect_started: [ability_effect_started_event],
    player_damaged: [player_damaged_event],
    champion_damaged: [champion_damaged_event],
    champion_killed: [champion_killed_event],
    harvest_started: [harvest_started_event],
    mana_chip_spawned: [mana_chip_spawned_event],
    word_resolve_started: [word_resolve_started_event],
    word_reveal_started: [word_reveal_started_event],
    choose_target_started: [choose_target_started_event],
    marker_turn_ended: [marker_turn_ended_event],
    marker_turn_started: [marker_turn_started_event],
    message_prompt: [message_prompt_event],
    ability_power_roll: [ability_power_roll_event],
    ability_power_resolved: [ability_power_resolved_event],
    explore_room_cards_swap: [explore_room_cards_swap_event],
    character_entered_room: [character_entered_room_event],
    knowledge_requested: [knowledge_requested_event],
    knowledge_given: [knowledge_given_event],
};
