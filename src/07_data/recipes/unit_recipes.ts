import type { board_game_mana_color_type } from "../../01_types/boardgame/board_game_combat_types";
import type { board_game_mana_cost_type } from "../../01_types/boardgame/board_game_combat_types";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";

export type rts2_unit_recipe_type = {
    id: string;
    label: string;
    unit_id: string;
    identity: identity_id_type;
    preferred_mana?: board_game_mana_color_type;
    cost: board_game_mana_cost_type;
};

export const rts2_manual_spawn_recipes: readonly rts2_unit_recipe_type[] = [
    {
        id: "civilian",
        label: "Civilian",
        unit_id: "civilian",
        identity: "civilian",
        cost: { red: 2, purple: 1 },
    },
    {
        id: "soldier",
        label: "Soldier",
        unit_id: "soldier",
        identity: "soldier",
        cost: { purple: 1, blue: 1, yellow: 1 },
    },
    {
        id: "tank",
        label: "Tank",
        unit_id: "tank",
        identity: "tank",
        cost: { blue: 1, yellow: 1, green: 5 },
    },
];
