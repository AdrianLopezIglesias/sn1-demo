// src/03_helpers/ai/normalize_score.ts
const base_score = 50;

export function normalize_score(modifiers: number[]): number {
    if (modifiers.length === 0) return base_score;
    const sum = base_score + modifiers.reduce((acc, val) => acc + val, 0);
    return sum / (modifiers.length + 1);
}
