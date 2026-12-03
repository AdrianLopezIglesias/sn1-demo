export type god_sim_layout_rect_type = {
    x: number;
    y: number;
    w: number;
    h: number;
};

const gap = 16;
const hud_left = 200;
const hud_right = 200;

export function god_sim_map_well(view_w: number, view_h: number): god_sim_layout_rect_type {
    return {
        x: hud_left,
        y: gap,
        w: Math.max(120, view_w - hud_left - hud_right),
        h: Math.max(120, view_h - gap * 2),
    };
}

export function god_sim_hud_rect(view_h: number): god_sim_layout_rect_type {
    return {
        x: gap,
        y: gap,
        w: hud_left - gap * 2,
        h: Math.max(120, view_h - gap * 2),
    };
}

export function god_sim_found_hud_rect(view_w: number, view_h: number): god_sim_layout_rect_type {
    return {
        x: view_w - hud_right + gap,
        y: gap,
        w: hud_right - gap * 2,
        h: Math.max(120, view_h - gap * 2),
    };
}
