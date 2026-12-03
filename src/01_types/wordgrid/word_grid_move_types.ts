import type { mana_color_type } from "./word_grid_types";

export type word_grid_mana_cost_type = Partial<Record<mana_color_type, number>> & {
    any?: number;
};

export type word_grid_move_target_type = "none" | "enemyChampion" | "allyChampion";

export type word_grid_move_effect_type =
    | { kind: "damageLp"; amount: number }
    | { kind: "percentLp"; portion: number }
    | { kind: "healLp"; amount: number }
    | { kind: "stripMana"; amount: number }
    | { kind: "stealMana"; amount: number }
    | { kind: "grantMana"; amount: number }
    | { kind: "autoResolve" };

export type word_grid_move_def_type = {
    move_id: string;
    name: string;
    cost: word_grid_mana_cost_type;
    target: word_grid_move_target_type;
    effects: readonly word_grid_move_effect_type[];
};

export type word_grid_pending_move_type = {
    champion_id: string;
    move_id: string;
};
