import type { board_game_move_def_type } from "../01_types/boardgame/board_game_combat_types";

export const boardgame001_moves: Record<string, board_game_move_def_type> = {
    rune_spark: {
        move_id: "rune_spark",
        name: "Spark",
        cost: { red: 2 },
        target: "rival",
        effects: [{ kind: "damagePlayer", amount_min: 3, amount_max: 5 }],
    },
    rune_brand: {
        move_id: "rune_brand",
        name: "Brand",
        cost: { red: 2, any: 1 },
        target: "targetEnemy",
        effects: [{ kind: "damageChampion", amount_min: 3, amount_max: 5 }],
    },
    ivy_thorns: {
        move_id: "ivy_thorns",
        name: "Thorns",
        cost: { green: 2 },
        target: "weakestEnemy",
        effects: [{ kind: "damageChampion", amount_min: 2, amount_max: 4 }],
    },
    ivy_mend: {
        move_id: "ivy_mend",
        name: "Mend",
        cost: { yellow: 2, any: 1 },
        target: "targetChampion",
        effects: [{ kind: "healChampion", amount_min: 3, amount_max: 7 }],
    },
    nyx_veilcut: {
        move_id: "nyx_veilcut",
        name: "Veilcut",
        cost: { purple: 2 },
        target: "rival",
        effects: [{ kind: "damagePlayer", amount_min: 3, amount_max: 5 }],
    },
    nyx_hex: {
        move_id: "nyx_hex",
        name: "Hex",
        cost: { purple: 2, any: 1 },
        target: "targetEnemy",
        effects: [
            {
                kind: "applyStatus",
                status_id: "injured",
                level_min: 1,
                level_max: 2,
                duration_turns: 3,
            },
        ],
    },
    ash_cinder: {
        move_id: "ash_cinder",
        name: "Cinder",
        cost: { red: 2, purple: 1 },
        target: "rival",
        effects: [{ kind: "damagePlayer", amount_min: 4, amount_max: 8 }],
    },
    ash_inferno: {
        move_id: "ash_inferno",
        name: "Inferno",
        cost: { red: 2, any: 1 },
        target: "randomEnemy",
        effects: [{ kind: "damageChampion", amount_min: 3, amount_max: 5 }],
    },
    fen_tide: {
        move_id: "fen_tide",
        name: "Tide",
        cost: { blue: 2 },
        target: "self",
        effects: [{ kind: "healPlayer", amount_min: 3, amount_max: 5 }],
    },
    fen_well: {
        move_id: "fen_well",
        name: "Well",
        cost: { blue: 2, green: 1 },
        target: "weakestAlly",
        effects: [
            {
                kind: "applyStatus",
                status_id: "haste",
                level_min: 1,
                level_max: 3,
                duration_turns: 2,
            },
        ],
    },
    sol_dawn: {
        move_id: "sol_dawn",
        name: "Dawn",
        cost: { yellow: 2 },
        target: "self",
        effects: [{ kind: "healChampion", amount_min: 3, amount_max: 7 }],
    },
    sol_flare: {
        move_id: "sol_flare",
        name: "Flare",
        cost: { yellow: 2, red: 1 },
        target: "targetEnemy",
        effects: [{ kind: "damageChampion", amount_min: 2, amount_max: 4 }],
    },
    wall_riftwalk: {
        move_id: "wall_riftwalk",
        name: "RiftWalk",
        cost: { blue: 1 },
        target: "targetMapLocation",
        range: 99,
        role: "tool",
        effects: [{ kind: "transportChampion" }],
    },
    wall_meditate: {
        move_id: "wall_meditate",
        name: "Meditate",
        cost: { yellow: 1 },
        target: "targetChampion",
        effects: [
            {
                kind: "removeStatusLevels",
                polarity: "debuff",
                levels: 2,
                pick: "random",
            },
        ],
    },
    wall_confrontation: {
        move_id: "wall_confrontation",
        name: "Confrontation",
        cost: { yellow: 1, green: 1 },
        target: "targetChampion",
        range: 2,
        effects: [{ kind: "damageChampion", amount_min: 4, amount_max: 8 }],
    },
    wall_find_the_truth: {
        move_id: "wall_find_the_truth",
        name: "The Truth",
        cost: { yellow: 1, blue: 1, green: 1, any: 1 },
        target: "rival",
        effects: [{ kind: "damagePlayer", amount_min: 10, amount_max: 18 }],
    },
    onn_corruption: {
        move_id: "onn_corruption",
        name: "Corruption",
        cost: { yellow: 1 },
        target: "self",
        role: "tool",
        effects: [{ kind: "grantMana", color: "purple", amount: 1 }],
    },
    onn_hex: {
        move_id: "onn_hex",
        name: "Hex",
        cost: { purple: 2 },
        target: "targetEnemy",
        range: 2,
        effects: [
            {
                kind: "applyStatus",
                status_id: "injured",
                level_min: 2,
                level_max: 4,
            },
        ],
    },
    onn_summon_voidspark: {
        move_id: "onn_summon_voidspark",
        name: "Summon VoidWisp",
        cost: { purple: 1, green: 1 },
        target: "self",
        effects: [{ kind: "summonChampion", template_id: "voidspark" }],
    },
    onn_dark_atmosphere: {
        move_id: "onn_dark_atmosphere",
        name: "Dark Atmosphere",
        cost: { red: 1, purple: 1 },
        target: "allEnemies",
        range: 1,
        effects: [{ kind: "damageChampion", amount_min: 5, amount_max: 11 }],
    },
    voidspark_grim_attack: {
        move_id: "voidspark_grim_attack",
        name: "Grim Attack",
        cost: { any: 1 },
        target: "randomEnemy",
        range: 2,
        effects: [{ kind: "damageChampion", amount_min: 1, amount_max: 3 }],
    },
    ean_fatal_strike: {
        move_id: "ean_fatal_strike",
        name: "Fatal Strike",
        cost: { yellow: 1, red: 1 },
        target: "targetEnemy",
        range: 1,
        effects: [{ kind: "damageChampion", amount_min: 4, amount_max: 10 }],
    },
    ean_saint_call: {
        move_id: "ean_saint_call",
        name: "Saint Call",
        cost: { any: 1 },
        target: "targetMapLocation",
        range: 99,
        role: "tool",
        require_mana_color: "yellow",
        effects: [{ kind: "transportChampion" }],
    },
    ean_restore: {
        move_id: "ean_restore",
        name: "Restore",
        cost: { yellow: 1, green: 1 },
        target: "self",
        effects: [{ kind: "healChampion", amount: 10 }],
    },
};

export function find_board_game_move(move_id: string): board_game_move_def_type | undefined {
    return boardgame001_moves[move_id];
}

export function is_manual_board_game_target(target: board_game_move_def_type["target"]): boolean {
    return target === "targetEnemy" || target === "targetAlly" || target === "targetChampion" || target === "targetMapLocation";
}
