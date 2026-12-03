import type { entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import type { event_kind_type } from "../01_types/components/event_queue_component";

export type event_handler_type = {
    cinema?: boolean;
    kind?: event_kind_type;
    attention_ticks?: number | ((payload?: Record<string, unknown>) => number);
    handle(manager: entity_manager_definition, rng: rng_definition, tick: number, payload?: Record<string, unknown>): void;
};
