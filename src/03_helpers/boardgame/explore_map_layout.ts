export type explore_layout_rect_type = {
    x: number;
    y: number;
    w: number;
    h: number;
};

const gap = 16;
const top_fan = 16;
const hand_reserve = 168;

export function explore_map_well(view_w: number, view_h: number): explore_layout_rect_type {
    const top = top_fan;
    return {
        x: gap,
        y: top,
        w: Math.max(120, view_w - gap * 2),
        h: Math.max(120, view_h - top - hand_reserve),
    };
}

export function explore_hud_rect(view_w: number, _view_h?: number): explore_layout_rect_type {
    return {
        x: gap,
        y: 8,
        w: Math.max(200, view_w - gap * 2),
        h: 24,
    };
}

export function point_in_rect(x: number, y: number, r: explore_layout_rect_type): boolean {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}
