export type zone_record_type = {
    last_seen_tick: number;
    enemy_count: number;
};

export type team_zone_memory_component_type = {
    zones: Map<number, zone_record_type>;
};
