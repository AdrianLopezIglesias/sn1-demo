import type { entity_type } from "../01_types/entity";
import type { view_component_type } from "../01_types/components/view_component";

export type with_view_opts_type = {
    name: string;
    x: number;
    y: number;
    width: number;
    height: number;
    displaying?: boolean;
    active?: boolean;
    zIndex?: number;
    draw_chrome?: boolean;
    background?: string;
    border?: string;
    draggable?: boolean;
    drag_bar_height?: number;
};

export const with_view =
    (opts: with_view_opts_type) =>
    (e: entity_type): entity_type => {
        const displaying = opts.displaying ?? true;
        const active = displaying ? (opts.active ?? true) : false;

        e.components.view = {
            name: opts.name,
            x: opts.x,
            y: opts.y,
            width: opts.width,
            height: opts.height,
            displaying,
            active,
            zIndex: opts.zIndex ?? 0,
            draw_chrome: opts.draw_chrome ?? false,
            background: opts.background ?? "#000000",
            border: opts.border ?? "#ffffff",
            draggable: opts.draggable ?? false,
            drag_bar_height: opts.drag_bar_height ?? 36,
            is_dragging: false,
            drag_grab_x: 0,
            drag_grab_y: 0,
        } satisfies view_component_type;
        return e;
    };
