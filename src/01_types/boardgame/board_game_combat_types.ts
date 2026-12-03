export type board_game_mana_color_type = "red" | "green" | "blue" | "yellow" | "purple";

export type board_game_mana_cost_type = Partial<Record<board_game_mana_color_type, number>> & {
    any?: number;
};

export type board_game_move_target_type =
    | "self"
    | "rival"
    | "weakestEnemy"
    | "randomEnemy"
    | "targetEnemy"
    | "weakestAlly"
    | "targetAlly"
    | "targetChampion"
    | "targetMapLocation"
    | "allEnemies";

export type board_game_status_id_type = "injured" | "haste" | "poison";

export type board_game_status_polarity_type = "buff" | "debuff";

export type board_game_status_instance_type = {
    status_id: board_game_status_id_type;
    level: number;
    since_turn: number;
    duration_turns: number;
};

export type board_game_move_effect_type =
    | { kind: "damagePlayer"; amount?: number; amount_min?: number; amount_max?: number }
    | { kind: "healPlayer"; amount?: number; amount_min?: number; amount_max?: number }
    | { kind: "damageChampion"; amount?: number; amount_min?: number; amount_max?: number }
    | { kind: "healChampion"; amount?: number; amount_min?: number; amount_max?: number }
    | {
          kind: "applyStatus";
          status_id: board_game_status_id_type;
          level?: number;
          level_min?: number;
          level_max?: number;
          duration_turns?: number;
      }
    | { kind: "removeStatusLevels"; polarity: board_game_status_polarity_type; levels: number; pick: "random" }
    | { kind: "transportChampion" }
    | { kind: "recolor_location_mana"; from: board_game_mana_color_type; to: board_game_mana_color_type }
    | { kind: "summonChampion"; template_id: string }
    | { kind: "grantMana"; color: board_game_mana_color_type; amount: number };

export type board_game_move_role_type = "desire" | "tool";

export type board_game_move_def_type = {
    move_id: string;
    name: string;
    cost: board_game_mana_cost_type;
    target: board_game_move_target_type;
    range?: number;
    role?: board_game_move_role_type;
    require_mana_color?: board_game_mana_color_type;
    effects: readonly board_game_move_effect_type[];
};

export type board_game_champion_def_type = {
    champion_id: string;
    player_id: string;
    slot: string;
    name: string;
    move_ids: readonly string[];
};

export type board_game_pending_cast_type = {
    caster_champion_id: string;
    move_id: string;
    option_champion_ids: string[];
    option_section_ids?: string[];
};

export type board_game_pending_transfer_type = {
    from_champion_id: string;
    color: board_game_mana_color_type;
    option_champion_ids: string[];
};

export type board_game_resolved_target_type =
    | { kind: "player"; player_id: string }
    | { kind: "champion"; champion_id: string }
    | { kind: "mapLocation"; section_id: string }
    | { kind: "champions"; champion_ids: string[] }
    | { kind: "needPick"; option_champion_ids: string[] }
    | { kind: "needPickLocation"; option_section_ids: string[] }
    | { kind: "none" };
