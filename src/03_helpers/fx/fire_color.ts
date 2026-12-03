import type { fx_fire_colors_type } from "../../01_types/components/fx_fire_component";
import { fire_color_presets } from "../../07_data/fx_catalog";

export type fire_rgb_type = { r: number; g: number; b: number };

export function list_fire_color_presets(): string[] {
    return Object.keys(fire_color_presets);
}

export function resolve_fire_colors(value: unknown): fx_fire_colors_type | undefined {
    if (typeof value === "string") {
        if (value in fire_color_presets) {
            const preset = fire_color_presets[value as keyof typeof fire_color_presets];
            return [preset[0], preset[1], preset[2]];
        }
        return undefined;
    }
    if (!Array.isArray(value) || value.length < 3) return undefined;
    if (value.slice(0, 3).some((c) => typeof c !== "string")) return undefined;
    return [value[0], value[1], value[2]];
}

export function parse_hex_color(hex: string): fire_rgb_type | null {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length === 3) {
        const r = parseInt(raw[0] + raw[0], 16);
        const g = parseInt(raw[1] + raw[1], 16);
        const b = parseInt(raw[2] + raw[2], 16);
        if ([r, g, b].some((n) => Number.isNaN(n))) return null;
        return { r, g, b };
    }
    if (raw.length === 6) {
        const r = parseInt(raw.slice(0, 2), 16);
        const g = parseInt(raw.slice(2, 4), 16);
        const b = parseInt(raw.slice(4, 6), 16);
        if ([r, g, b].some((n) => Number.isNaN(n))) return null;
        return { r, g, b };
    }
    return null;
}

export function lerp(a: number, b: number, t: number): number {
    return a + (b - a) * t;
}

export function lerp_rgb(a: fire_rgb_type, b: fire_rgb_type, t: number): fire_rgb_type {
    return {
        r: Math.round(lerp(a.r, b.r, t)),
        g: Math.round(lerp(a.g, b.g, t)),
        b: Math.round(lerp(a.b, b.b, t)),
    };
}

export function sample_fire_rgb(colors: [string, string, string], t: number): fire_rgb_type {
    const hot = parse_hex_color(colors[0]) ?? { r: 255, g: 244, b: 180 };
    const mid = parse_hex_color(colors[1]) ?? { r: 255, g: 120, b: 20 };
    const cool = parse_hex_color(colors[2]) ?? { r: 176, g: 16, b: 0 };
    if (t >= 0.55) return lerp_rgb(mid, hot, (t - 0.55) / 0.45);
    return lerp_rgb(cool, mid, t / 0.55);
}

export function rgb_css(c: fire_rgb_type, alpha: number): string {
    return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}
