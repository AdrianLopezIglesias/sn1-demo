export type attention_ability_id_type = "ballistic";

export type player_abilities_component_type = {
    selected: attention_ability_id_type;
    /** Tick when ballistic becomes available again */
    ballistic_ready_at: number;
};
