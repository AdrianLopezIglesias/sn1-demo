import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { command_type } from "../../01_types/components/command_queue_component";
import type { event_kind_type, event_queue_component_type, game_event_type } from "../../01_types/components/event_queue_component";
import type { command_queue_component_type } from "../../01_types/components/command_queue_component";
import { record_dispatch } from "./dispatch_log";

export function get_event_queue(manager: entity_manager_definition): event_queue_component_type | undefined {
    return manager.query(["event_queue"])[0]?.components.event_queue;
}

export function get_command_queue(manager: entity_manager_definition): command_queue_component_type | undefined {
    return manager.query(["command_queue"])[0]?.components.command_queue;
}

export function event_kind(event: game_event_type): event_kind_type {
    return event.kind ?? "immediate";
}

function record_command_enqueue(command: command_type): void {
    record_dispatch({
        op: "enqueue",
        channel: "command",
        name: command.action,
        payload: command.payload,
    });
}

export function enqueue_command(queue: command_queue_component_type, command: command_type): void {
    queue.commands.push(command);
    record_command_enqueue(command);
}

export function enqueue_command_next(queue: command_queue_component_type, command: command_type): void {
    queue.commands.unshift(command);
    record_command_enqueue(command);
}

export function enqueue_immediate_command(queue: command_queue_component_type, command: command_type): void {
    if (!queue.immediate) queue.immediate = [];
    queue.immediate.push(command);
    record_dispatch({
        op: "enqueue",
        channel: "command",
        name: command.action,
        kind: "immediate",
        payload: command.payload,
    });
}

export function enqueue_event(queue: event_queue_component_type, event: game_event_type): void {
    const kind = event_kind(event);
    const attention_ticks = event.attention_ticks ?? 0;
    queue.events.unshift({
        type: event.type,
        payload: event.payload,
        kind,
        attention_ticks,
    });
    record_dispatch({
        op: "enqueue",
        channel: "event",
        name: event.type,
        kind,
        attention_ticks,
        payload: event.payload,
    });
}

export function has_active_attention(queue: event_queue_component_type): boolean {
    return queue.active_event != null;
}

export function has_cascade_waiting(queue: event_queue_component_type): boolean {
    return queue.events.some((event) => event_kind(event) === "cascade");
}

export function should_hold_commands(queue: event_queue_component_type): boolean {
    return has_active_attention(queue) || has_cascade_waiting(queue);
}
