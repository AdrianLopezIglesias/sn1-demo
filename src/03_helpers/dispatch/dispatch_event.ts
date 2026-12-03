import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { game_event_type } from "../../01_types/components/event_queue_component";
import { event_registry } from "../../06_events/event_registry";

export function dispatch_event(manager: entity_manager_definition, rng: rng_definition, tick: number, event: game_event_type): void {
    const handlers = event_registry[event.type];
    if (!handlers) return;
    for (const handler of handlers) {
        handler.handle(manager, rng, tick, event.payload);
    }
}
