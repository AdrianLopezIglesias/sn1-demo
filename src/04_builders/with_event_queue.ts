import { type entity_type } from "../01_types/entity";

export const with_event_queue =
    () =>
    (e: entity_type): entity_type => {
        e.components.event_queue = { events: [], active_event: null };
        return e;
    };
