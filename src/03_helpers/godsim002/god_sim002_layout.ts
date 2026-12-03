export type god_sim002_layout_rect_type = {
    x: number;
    y: number;
    w: number;
    h: number;
};

const gap = 16;
const panel_w = 248;

export function god_sim002_map_well(view_w: number, view_h: number): god_sim002_layout_rect_type {
    return {
        x: gap,
        y: gap,
        w: Math.max(120, view_w - gap * 2 - panel_w),
        h: Math.max(120, view_h - gap * 2),
    };
}

export function god_sim002_panel_rect(view_w: number, view_h: number): god_sim002_layout_rect_type {
    return {
        x: view_w - panel_w,
        y: gap,
        w: panel_w - gap,
        h: Math.max(120, view_h - gap * 2),
    };
}
