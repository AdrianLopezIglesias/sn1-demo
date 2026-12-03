import type { rts2_main_view_type } from "../../01_types/components/rts2_dock_component";
import type { dock_rect_type } from "./rts2_dock_layout";
import { is } from "../sn1/is";

export function rts2_clock_rect(): dock_rect_type {
    return {
        x: 12,
        y: 12,
        w: 92,
        h: 44,
    };
}

export function rts2_left_chrome_right(): number {
    const clock = rts2_clock_rect();
    return clock.x + clock.w;
}

export function rts2_main_view_of(main_view: rts2_main_view_type | undefined): rts2_main_view_type {
    const is_notebook = is(main_view, "equal_to", "notebook");
    if (is_notebook) {
        return "notebook";
    }
    const is_board = is(main_view, "equal_to", "board");
    if (is_board) {
        return "board";
    }
    return "map";
}
