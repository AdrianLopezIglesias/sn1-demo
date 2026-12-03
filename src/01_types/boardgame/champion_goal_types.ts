export type champion_goal_kind_type = "gather_mana" | "reposition" | "end_turn" | "cast_move" | "transfer_mana" | "complete_pending";

export type champion_desire_next_kind_type = "walk" | "portal" | "pickMana" | "cast" | "transfer" | "end_turn" | "confirmCast";

export type champion_goal_type = {
    type: champion_goal_kind_type;
};

export type champion_goal_metadata_type = {
    mana_id?: number;
    section_id?: string;
    move_id?: string;
    target_champion_id?: string;
    target_section_id?: string;
    color?: string;
    next_kind?: champion_desire_next_kind_type;
};

export type champion_goal_evaluation_type = {
    score: number;
    goal: champion_goal_type;
    metadata: champion_goal_metadata_type;
};
