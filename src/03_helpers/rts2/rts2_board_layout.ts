import type { rts2_board_tab_type } from "../../01_types/components/rts2_dock_component";
import type { dock_rect_type } from "./rts2_dock_layout";
import { rts2_dock_width } from "./rts2_dock_layout";
import { rts2_clock_rect, rts2_left_chrome_right } from "./rts2_view_switch_layout";
import { is } from "../sn1/is";

export type rts2_board_chip_type = {
    id: rts2_board_tab_type;
    label: string;
    rect: dock_rect_type;
};

export type rts2_board_layout_type = {
    panel: dock_rect_type;
    tab_chips: rts2_board_chip_type[];
    table: dock_rect_type;
    row_height: number;
};

export function rts2_board_tab_of(board_tab: rts2_board_tab_type | undefined): rts2_board_tab_type {
    const is_workers = is(board_tab, "equal_to", "workers");
    if (is_workers) {
        return "workers";
    }
    return "resources";
}

export function rts2_board_layout(canvas_width: number, canvas_height: number): rts2_board_layout_type {
    const panel: dock_rect_type = {
        x: 0,
        y: 0,
        w: canvas_width - rts2_dock_width,
        h: canvas_height,
    };
    const pad = 16;
    const clock = rts2_clock_rect();
    const content_x = rts2_left_chrome_right() + pad;
    const chip_h = 28;
    const chip_gap = 8;
    const chip_y = clock.y + 8;
    const tab_ids: rts2_board_tab_type[] = ["resources", "workers"];
    const tab_labels = ["resources", "workers"];
    const tab_widths = [96, 88];
    const tab_chips: rts2_board_chip_type[] = [];
    let chip_x = content_x;
    let tab_index = 0;
    while (is(tab_index, "lower_than", tab_ids.length)) {
        const chip_w = tab_widths[tab_index];
        tab_chips.push({
            id: tab_ids[tab_index],
            label: tab_labels[tab_index],
            rect: {
                x: chip_x,
                y: chip_y,
                w: chip_w,
                h: chip_h,
            },
        });
        chip_x = chip_x + chip_w + chip_gap;
        tab_index = tab_index + 1;
    }
    const table_y = clock.y + clock.h + 16;
    const table: dock_rect_type = {
        x: content_x,
        y: table_y,
        w: panel.x + panel.w - content_x - pad,
        h: panel.h - table_y - pad,
    };
    return {
        panel,
        tab_chips,
        table,
        row_height: 28,
    };
}
