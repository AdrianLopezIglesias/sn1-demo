import type { board_game_champion_def_type } from "../01_types/boardgame/board_game_combat_types";

export type champion_template_type = {
    template_id: string;
    name: string;
    move_ids: readonly string[];
    personality?: readonly string[];
    life_points?: number;
    base_ap?: number;
};

export const champion_templates: readonly champion_template_type[] = [
    { template_id: "rune", name: "rune", move_ids: ["rune_spark", "rune_brand"] },
    { template_id: "ivy", name: "ivy", move_ids: ["ivy_thorns", "ivy_mend"] },
    { template_id: "nyx", name: "nyx", move_ids: ["nyx_veilcut", "nyx_hex"] },
    { template_id: "ash", name: "ash", move_ids: ["ash_cinder", "ash_inferno"] },
    { template_id: "fen", name: "fen", move_ids: ["fen_tide", "fen_well"] },
    { template_id: "sol", name: "sol", move_ids: ["sol_dawn", "sol_flare"] },
    {
        template_id: "wall",
        name: "wall",
        move_ids: ["wall_riftwalk", "wall_meditate", "wall_confrontation", "wall_find_the_truth"],
    },
    {
        template_id: "onn",
        name: "onn",
        personality: ["purple", "green", "red"],
        move_ids: ["onn_corruption", "onn_hex", "onn_summon_voidspark", "onn_dark_atmosphere"],
    },
    {
        template_id: "voidspark",
        name: "VoidWisp",
        personality: ["purple", "green"],
        life_points: 2,
        base_ap: 2,
        move_ids: ["voidspark_grim_attack"],
    },
    {
        template_id: "ean",
        name: "ean",
        personality: ["yellow", "red", "green"],
        move_ids: ["ean_fatal_strike", "ean_saint_call", "ean_restore"],
    },
    // TODO add ean fourth move
];

const fixed_001_roster: readonly {
    player_id: string;
    slot: string;
    template_id: string;
}[] = [
    { player_id: "p1", slot: "C1", template_id: "rune" },
    { player_id: "p1", slot: "C2", template_id: "ivy" },
    { player_id: "p1", slot: "C3", template_id: "nyx" },
    { player_id: "p2", slot: "C1", template_id: "ash" },
    { player_id: "p2", slot: "C2", template_id: "fen" },
    { player_id: "p2", slot: "C3", template_id: "sol" },
];

export function champion_template_by_id(template_id: string): champion_template_type | undefined {
    return champion_templates.find((t) => t.template_id === template_id);
}

export const boardgame001_champions: readonly board_game_champion_def_type[] = fixed_001_roster.map((row) => {
    const template = champion_template_by_id(row.template_id);
    return {
        champion_id: `${row.player_id}_${row.slot}`,
        player_id: row.player_id,
        slot: row.slot,
        name: template?.name ?? row.template_id,
        move_ids: template ? [...template.move_ids] : [],
    };
});

export function champion_def_by_id(champion_id: string): board_game_champion_def_type | undefined {
    return boardgame001_champions.find((c) => c.champion_id === champion_id);
}
