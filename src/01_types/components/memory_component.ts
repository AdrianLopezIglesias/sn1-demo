export type chunk_memory_type = {
    last_visited: number;
    last_seen: number;
    last_enemy_seen: number;
    last_ally_seen: number;
};

export type memory_component_type = {
    chunks: Map<string, chunk_memory_type>;
    last_evaluated_scores?: Map<string, number>;
};
