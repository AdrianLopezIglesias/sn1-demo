import type { dock_rect_type } from "./rts2_dock_layout";
import { rts2_dock_width } from "./rts2_dock_layout";
import { rts2_clock_rect, rts2_left_chrome_right } from "./rts2_view_switch_layout";
import { is } from "../sn1/is";

export type rts2_ledger_chip_type = {
    id: string;
    label: string;
    rect: dock_rect_type;
};

export type rts2_ledger_layout_type = {
    panel: dock_rect_type;
    title: dock_rect_type;
    side_chips: rts2_ledger_chip_type[];
    resource_chips: rts2_ledger_chip_type[];
    table: dock_rect_type;
    row_height: number;
};

export function rts2_ledger_layout(
    canvas_width: number,
    canvas_height: number,
    resource_ids: readonly string[],
): rts2_ledger_layout_type {
    const panel: dock_rect_type = {
        x: 0,
        y: 0,
        w: canvas_width - rts2_dock_width,
        h: canvas_height,
    };
    const pad = 16;
    const clock = rts2_clock_rect();
    const content_x = rts2_left_chrome_right() + pad;
    const title: dock_rect_type = {
        x: content_x,
        y: clock.y + 6,
        w: 96,
        h: 32,
    };
    const chip_h = 28;
    const chip_gap = 8;
    const chip_y = clock.y + 8;
    const side_ids = ["any", "buy", "sell"];
    const side_labels = ["all", "buy", "sell"];
    const side_chips: rts2_ledger_chip_type[] = [];
    let chip_x = title.x + title.w + 12;
    let side_index = 0;
    while (is(side_index, "lower_than", side_ids.length)) {
        const label = side_labels[side_index];
        const chip_w = 56;
        side_chips.push({
            id: side_ids[side_index],
            label,
            rect: {
                x: chip_x,
                y: chip_y,
                w: chip_w,
                h: chip_h,
            },
        });
        chip_x = chip_x + chip_w + chip_gap;
        side_index = side_index + 1;
    }
    const resource_y = clock.y + clock.h + 12;
    const resource_chips: rts2_ledger_chip_type[] = [];
    chip_x = content_x;
    resource_chips.push({
        id: "any",
        label: "all goods",
        rect: {
            x: chip_x,
            y: resource_y,
            w: 88,
            h: chip_h,
        },
    });
    chip_x = chip_x + 88 + chip_gap;
    let resource_index = 0;
    while (is(resource_index, "lower_than", resource_ids.length)) {
        const resource_id = resource_ids[resource_index];
        const chip_w = Math.max(64, resource_id.length * 9 + 20);
        const chip_overflows = is(chip_x + chip_w, "larger_than", panel.x + panel.w - pad);
        if (chip_overflows) {
            break;
        }
        resource_chips.push({
            id: resource_id,
            label: resource_id,
            rect: {
                x: chip_x,
                y: resource_y,
                w: chip_w,
                h: chip_h,
            },
        });
        chip_x = chip_x + chip_w + chip_gap;
        resource_index = resource_index + 1;
    }
    const table_y = resource_y + chip_h + 16;
    const table: dock_rect_type = {
        x: content_x,
        y: table_y,
        w: panel.x + panel.w - content_x - pad,
        h: panel.h - table_y - pad,
    };
    return {
        panel,
        title,
        side_chips,
        resource_chips,
        table,
        row_height: 28,
    };
}
