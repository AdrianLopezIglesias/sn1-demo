export type dialog001_layout_rect_type = {
    x: number;
    y: number;
    w: number;
    h: number;
};

const gap = 16;
const mind_w = 360;

export function dialog001_map_rect(view_w: number, view_h: number): dialog001_layout_rect_type {
    return {
        x: gap,
        y: gap,
        w: Math.max(160, view_w - gap * 3 - mind_w),
        h: Math.max(90, Math.floor(view_h * 0.28)),
    };
}

export function dialog001_talk_rect(view_w: number, view_h: number): dialog001_layout_rect_type {
    const map = dialog001_map_rect(view_w, view_h);
    return {
        x: gap,
        y: map.y + map.h + gap,
        w: map.w,
        h: Math.max(120, view_h - map.y - map.h - gap * 2),
    };
}

export function dialog001_mind_rect(view_w: number, view_h: number): dialog001_layout_rect_type {
    return {
        x: view_w - mind_w - gap,
        y: gap,
        w: mind_w,
        h: Math.max(120, view_h - gap * 2),
    };
}
