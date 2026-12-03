export type event_kind_type = "immediate" | "cascade";

export type game_event_type = {
    type: string;
    payload?: Record<string, unknown>;
    kind?: event_kind_type;
    attention_ticks?: number;
};

export type active_attention_event_type = {
    type: string;
    payload?: Record<string, unknown>;
    started_tick: number;
    attention_ticks: number;
};

export type event_queue_component_type = {
    events: game_event_type[];
    active_event: active_attention_event_type | null;
};
