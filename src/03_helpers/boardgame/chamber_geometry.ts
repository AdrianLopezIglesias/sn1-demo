import type { chamber_rect_type } from "../../01_types/components/board_game_section_component";
import type { rng_definition } from "../../02_engine/rng";
import { clamp } from "../math/clamp";

export function rects_overlap(a: chamber_rect_type, b: chamber_rect_type, pad = 0): boolean {
    return a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;
}

export function point_in_rects(px: number, py: number, rects: readonly chamber_rect_type[]): boolean {
    for (const r of rects) {
        if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
            return true;
        }
    }
    return false;
}

export function rects_centroid(rects: readonly chamber_rect_type[]): {
    x: number;
    y: number;
} {
    let area = 0;
    let cx = 0;
    let cy = 0;
    for (const r of rects) {
        const a = Math.max(1, r.w * r.h);
        area += a;
        cx += (r.x + r.w / 2) * a;
        cy += (r.y + r.h / 2) * a;
    }
    return { x: cx / area, y: cy / area };
}

export function clamp_point_to_rects(px: number, py: number, rects: readonly chamber_rect_type[], inset = 0): { x: number; y: number } {
    if (rects.length === 0) return { x: px, y: py };
    for (const r of rects) {
        const x0 = r.x + inset;
        const y0 = r.y + inset;
        const x1 = r.x + r.w - inset;
        const y1 = r.y + r.h - inset;
        if (px >= x0 && px <= x1 && py >= y0 && py <= y1) {
            return { x: px, y: py };
        }
    }
    let best = { x: px, y: py };
    let best_d = Infinity;
    for (const r of rects) {
        const x = clamp(px, r.x + inset, r.x + r.w - inset);
        const y = clamp(py, r.y + inset, r.y + r.h - inset);
        const d = Math.hypot(x - px, y - py);
        if (d < best_d) {
            best_d = d;
            best = { x, y };
        }
    }
    return best;
}

export function random_point_in_rects(rects: readonly chamber_rect_type[], rng: rng_definition, inset = 8): { x: number; y: number } {
    const weights = rects.map((r) => Math.max(1, (r.w - inset * 2) * (r.h - inset * 2)));
    let pick = rng.generate(
        0,
        weights.reduce((s, w) => s + w, 0),
    );
    for (let i = 0; i < rects.length; i++) {
        pick -= weights[i];
        if (pick > 0 && i < rects.length - 1) continue;
        const r = rects[i];
        const iw = Math.max(1, r.w - inset * 2);
        const ih = Math.max(1, r.h - inset * 2);
        return {
            x: r.x + inset + rng.generate(0, iw),
            y: r.y + inset + rng.generate(0, ih),
        };
    }
    return rects_centroid(rects);
}
