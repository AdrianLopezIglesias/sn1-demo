import type { mana_color_type } from "../../01_types/wordgrid/word_grid_types";
import type { rng_definition } from "../../02_engine/rng";

export const mana_colors: readonly mana_color_type[] = ["red", "green", "blue", "yellow", "purple"];

export const mana_color_hex: Record<mana_color_type, string> = {
    red: "#e04545",
    green: "#3cb86a",
    blue: "#3d7eff",
    yellow: "#e6c21a",
    purple: "#a64de6",
};

export function random_mana_color(rng: rng_definition): mana_color_type {
    return mana_colors[rng.generate_int(0, mana_colors.length - 1)];
}

export function random_letter(rng: rng_definition): string {
    return String.fromCharCode(65 + rng.generate_int(0, 25));
}

export function empty_mana(): Record<mana_color_type, number> {
    return {
        red: 0,
        green: 0,
        blue: 0,
        yellow: 0,
        purple: 0,
    };
}

export function letter_fill(color: mana_color_type): string {
    return color === "yellow" ? "#2a2410" : "#ffffff";
}

function parse_hex(hex: string): { r: number; g: number; b: number } {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    return {
        r: parseInt(raw.slice(0, 2), 16),
        g: parseInt(raw.slice(2, 4), 16),
        b: parseInt(raw.slice(4, 6), 16),
    };
}

function to_hex(r: number, g: number, b: number): string {
    const h = (n: number) =>
        Math.max(0, Math.min(255, Math.round(n)))
            .toString(16)
            .padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`;
}

export function mana_ring_palette(color: mana_color_type): [string, string, string] {
    const c = parse_hex(mana_color_hex[color]);
    return [to_hex(c.r + 70, c.g + 70, c.b + 70), mana_color_hex[color], to_hex(c.r * 0.45, c.g * 0.45, c.b * 0.45)];
}
