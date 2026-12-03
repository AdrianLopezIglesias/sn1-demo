// What a worker has heard teammates call out: "I am going to spawner N".
// heard: caller id -> the spawner she said she is heading to, and the tick she said it.
//   A newer call from the same teammate replaces her older one.
//   Calls older than harvest_call_memory_ticks are forgotten.
export type harvest_call_type = {
    target_id: number;
    tick: number;
};

export type harvest_calls_component_type = {
    heard: Record<number, harvest_call_type>;
};
