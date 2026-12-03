export type god_sim002_sim_stats_type = {
    reading_speed: number;
};

export type god_sim002_sim_component_type = {
    name: string;
    stats: god_sim002_sim_stats_type;
    knowledge_ids: string[];
    activity: string;
    activity_progress: number;
    carry_knowledge_id: string | null;
    carry_fill: string | null;
    job: "idle" | "walk" | "pick";
    target_id: number | null;
    wait_ticks: number;
    wait_ticks_max: number;
    start_x: number;
    start_y: number;
};
