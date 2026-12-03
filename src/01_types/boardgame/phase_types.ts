/** Stable player id in turn schedule / priority. */
export type match_player_id_type = string;

/** Catalog + runtime phase id. */
export type phase_id_type = string;

export type phase_definition_type = {
    id: phase_id_type;
    next_phase_id: phase_id_type;
    uses_priority: boolean;
    advance_turn_on_enter?: boolean;
};

export type effect_stack_item_kind_type = "place_board_game_piece";

export type effect_stack_item_type = {
    id: number;
    kind: effect_stack_item_kind_type;
    issuer_player_id: match_player_id_type;
    payload: Record<string, unknown>;
};

export type marker_turn_entry_type = {
    piece_id: number;
    owner_player_id: match_player_id_type;
    champion_id: string;
};

export type match_flow_state_type = {
    phase_id: phase_id_type;
    player_order: match_player_id_type[];
    turn_index: number;
    turn_round: number;
    priority_player_id: match_player_id_type | null;
    effect_stack: effect_stack_item_type[];
    next_stack_id: number;
    /** Ordered marker turns for the current champion round. */
    marker_turn_order: marker_turn_entry_type[];
    marker_turn_index: number;
    /** Active marker piece id for the current turn. */
    active_marker_piece_id: number | null;
    /** Action points remaining for the active marker. */
    action_points: number;
    action_points_max: number;
    champion_round: number;
    mana_discovery_done?: boolean;
    mana_discovery_remaining?: number;
    mana_discovery_cooldown_ticks?: number;
    behavior_think_ready_tick?: number;
    behavior_plan_champion_id?: string;
    behavior_plan_section_id?: string;
};
