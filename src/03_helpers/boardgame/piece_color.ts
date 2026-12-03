import type { entity_type } from "../../01_types/entity";
import { shift_rgb, rgb_to_hex, type rgb_type } from "../fx/explosion_palette";

function parse_hex(hex: string): rgb_type | null {
    const raw = hex.startsWith("#") ? hex.slice(1) : hex;
    if (raw.length !== 6) return null;
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    if ([r, g, b].some((n) => Number.isNaN(n))) return null;
    return { r, g, b };
}

/** Fill color of a board chip / marker, if present. */
export function piece_fill_color(entity: entity_type): string {
    const d = entity.components.representation?.drawable;
    if (d?.kind === "boardGameDisc") {
        return d.fill_color ?? d.color ?? "#ffffff";
    }
    return "#ffffff";
}

/** Light / main / dark shades of a solid chip color (for ring bursts). */
export function palette_from_fill(hex: string): [string, string, string] {
    const c = parse_hex(hex);
    if (!c) return ["#ffffff", hex, "#444444"];
    const light = shift_rgb(c, 140, 140, 140);
    const mid = shift_rgb(c, 35, 35, 35);
    const dark = shift_rgb(c, -55, -55, -55);
    return [rgb_to_hex(light), rgb_to_hex(mid), rgb_to_hex(dark)];
}

export function palette_from_entity(entity: entity_type): [string, string, string] {
    return palette_from_fill(piece_fill_color(entity));
}
