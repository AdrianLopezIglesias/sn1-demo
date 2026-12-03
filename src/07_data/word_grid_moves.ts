import type { word_grid_move_def_type } from "../01_types/wordgrid/word_grid_move_types";

export const word_grid_moves_by_champion: Record<string, readonly word_grid_move_def_type[]> = {
    rune: [
        {
            move_id: "rune_brand",
            name: "Brand",
            cost: { red: 3, yellow: 3 },
            target: "none",
            effects: [{ kind: "percentLp", portion: 0.4 }],
        },
        {
            move_id: "rune_strike",
            name: "Strike",
            cost: { red: 5, any: 3 },
            target: "none",
            effects: [{ kind: "damageLp", amount: 5 }],
        },
    ],
    ivy: [
        {
            move_id: "ivy_thorns",
            name: "Thorns",
            cost: { green: 2, any: 5 },
            target: "enemyChampion",
            effects: [{ kind: "stripMana", amount: 5 }],
        },
        {
            move_id: "ivy_bloom",
            name: "Bloom",
            cost: { green: 3, blue: 2 },
            target: "none",
            effects: [{ kind: "autoResolve" }],
        },
    ],
    nyx: [
        {
            move_id: "nyx_veilcut",
            name: "Veilcut",
            cost: { purple: 3, yellow: 2 },
            target: "none",
            effects: [{ kind: "damageLp", amount: 4 }],
        },
        {
            move_id: "nyx_siphon",
            name: "Siphon",
            cost: { purple: 4, any: 3 },
            target: "enemyChampion",
            effects: [{ kind: "stealMana", amount: 4 }],
        },
    ],
    ash: [
        {
            move_id: "ash_cinder",
            name: "Cinder",
            cost: { red: 3, purple: 2 },
            target: "none",
            effects: [{ kind: "damageLp", amount: 6 }],
        },
        {
            move_id: "ash_inferno",
            name: "Inferno",
            cost: { red: 4, yellow: 2 },
            target: "none",
            effects: [{ kind: "percentLp", portion: 0.25 }],
        },
    ],
    fen: [
        {
            move_id: "fen_tide",
            name: "Tide",
            cost: { blue: 2, any: 3 },
            target: "none",
            effects: [{ kind: "healLp", amount: 4 }],
        },
        {
            move_id: "fen_well",
            name: "Well",
            cost: { blue: 3, green: 2 },
            target: "allyChampion",
            effects: [{ kind: "grantMana", amount: 4 }],
        },
    ],
    sol: [
        {
            move_id: "sol_dawn",
            name: "Dawn",
            cost: { yellow: 2, any: 3 },
            target: "none",
            effects: [{ kind: "healLp", amount: 5 }],
        },
        {
            move_id: "sol_flare",
            name: "Flare",
            cost: { yellow: 4, red: 2 },
            target: "none",
            effects: [
                { kind: "damageLp", amount: 3 },
                { kind: "healLp", amount: 3 },
            ],
        },
    ],
};

export function moves_for_champion(name: string): readonly word_grid_move_def_type[] {
    return word_grid_moves_by_champion[name] ?? [];
}

export function find_champion_move(name: string, move_id: string): word_grid_move_def_type | undefined {
    return moves_for_champion(name).find((m) => m.move_id === move_id);
}
