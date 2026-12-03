import type { word_grid_champion_def_type } from "../01_types/wordgrid/word_grid_types";

export const word_grid_champions: readonly word_grid_champion_def_type[] = [
    {
        champion_id: "p1_c1",
        player_id: "p1",
        slot: "C1",
        name: "rune",
        liked_words: ["BLAZE", "STORM", "OATH", "CROWN", "FLAME"],
    },
    {
        champion_id: "p1_c2",
        player_id: "p1",
        slot: "C2",
        name: "ivy",
        liked_words: ["GROVE", "LEAF", "BLOOM", "ROOT", "VINE"],
    },
    {
        champion_id: "p1_c3",
        player_id: "p1",
        slot: "C3",
        name: "nyx",
        liked_words: ["SHADOW", "NIGHT", "MOON", "MIST", "DUSK"],
    },
    {
        champion_id: "p2_c1",
        player_id: "p2",
        slot: "C1",
        name: "ash",
        liked_words: ["EMBER", "SPARK", "SMOKE", "HEAT", "COAL"],
    },
    {
        champion_id: "p2_c2",
        player_id: "p2",
        slot: "C2",
        name: "fen",
        liked_words: ["RIVER", "WAVE", "TIDE", "REEF", "RAIN"],
    },
    {
        champion_id: "p2_c3",
        player_id: "p2",
        slot: "C3",
        name: "sol",
        liked_words: ["LIGHT", "DAWN", "RAY", "GLOW", "sun"],
    },
];

export function all_liked_words(): string[] {
    const words: string[] = [];
    for (const champ of word_grid_champions) {
        for (const word of champ.liked_words) {
            words.push(word);
        }
    }
    return words;
}

export function liked_words_for_player(player_id: "p1" | "p2"): string[] {
    const words: string[] = [];
    for (const champ of word_grid_champions) {
        if (champ.player_id !== player_id) continue;
        for (const word of champ.liked_words) {
            words.push(word);
        }
    }
    return words;
}
