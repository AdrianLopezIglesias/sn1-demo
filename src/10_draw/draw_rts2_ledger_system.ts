import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rts2_ledger_operator_label, rts2_ledger_station_label } from "../03_helpers/rts2/rts2_ledger_labels";
import { rts2_ledger_layout } from "../03_helpers/rts2/rts2_ledger_layout";
import { rts2_main_view_of } from "../03_helpers/rts2/rts2_view_switch_layout";
import { is } from "../03_helpers/sn1/is";
import { is_missing, is_number, is_string } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { query_operation_lines } from "../11_market/ledger";
import { market_side } from "../11_market/types";
import type { ledger_query_criteria_type, operation_line_type } from "../11_market/types";

function resource_ids_from_lines(lines: readonly operation_line_type[]): string[] {
    const seen: string[] = [];
    for (const line of lines) {
        let already_listed = false;
        for (const listed of seen) {
            const is_same = is(listed, "equal_to", line.resource_id);
            if (is_same) {
                already_listed = true;
            }
        }
        if (already_listed) {
            continue;
        }
        seen.push(line.resource_id);
    }
    return seen;
}

function draw_chip(
    ctx: CanvasRenderingContext2D,
    rect: { x: number; y: number; w: number; h: number },
    label: string,
    selected: boolean,
) {
    ctx.fillStyle = selected ? "rgba(40, 34, 28, 0.96)" : "rgba(20, 16, 14, 0.9)";
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
    ctx.strokeStyle = selected ? "#c8b090" : "#6a5a48";
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
    ctx.fillStyle = selected ? "#f0e6d4" : "#9a8a78";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2);
}

export class draw_rts2_ledger_system_definition implements system_type {
    constructor(private ctx: CanvasRenderingContext2D) {}

    update(manager: entity_manager_definition): void {
        const dock_entity = manager.query(["rts2_dock"])[0];
        if (is_missing(dock_entity)) {
            return;
        }
        const dock = dock_entity.components.rts2_dock;
        if (is_missing(dock)) {
            return;
        }
        const main_view = rts2_main_view_of(dock.main_view);
        const notebook_is_closed = is(main_view, "different_than", "notebook");
        if (notebook_is_closed) {
            return;
        }
        const holder = manager.query(["market_ledger"])[0];
        let lines: operation_line_type[] = [];
        if (not(is_missing(holder))) {
            const ledger = holder.components.market_ledger;
            if (not(is_missing(ledger))) {
                const side_filter = dock.ledger_side_filter;
                let side: ledger_query_criteria_type["side"] = "any";
                const filter_is_buy = is(side_filter, "equal_to", "buy");
                if (filter_is_buy) {
                    side = market_side.buy;
                }
                const filter_is_sell = is(side_filter, "equal_to", "sell");
                if (filter_is_sell) {
                    side = market_side.sell;
                }
                let resource_id: ledger_query_criteria_type["resource_id"] = "any";
                const resource_filter = dock.ledger_resource_filter;
                const resource_is_set = is_string(resource_filter) && is(resource_filter, "different_than", "any");
                if (resource_is_set) {
                    resource_id = resource_filter as ledger_query_criteria_type["resource_id"];
                }
                let operator_id: ledger_query_criteria_type["operator_id"] = "any";
                if (is_number(dock.ledger_operator_filter)) {
                    operator_id = dock.ledger_operator_filter;
                }
                let station_id: ledger_query_criteria_type["station_id"] = "any";
                if (is_number(dock.ledger_station_filter)) {
                    station_id = dock.ledger_station_filter;
                }
                lines = query_operation_lines(ledger.operations_ledger, {
                    operator_id,
                    station_id,
                    side,
                    resource_id,
                });
            }
        }
        const all_lines = not(is_missing(holder)) && not(is_missing(holder.components.market_ledger))
            ? holder.components.market_ledger.operations_ledger
            : [];
        const resource_ids = resource_ids_from_lines(all_lines);
        const layout = rts2_ledger_layout(this.ctx.canvas.width, this.ctx.canvas.height, resource_ids);
        this.ctx.save();
        this.ctx.fillStyle = "rgba(12, 10, 9, 0.96)";
        this.ctx.fillRect(layout.panel.x, layout.panel.y, layout.panel.w, layout.panel.h);
        this.ctx.fillStyle = "#f0e6d4";
        this.ctx.font = "700 22px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "top";
        this.ctx.fillText("ledger", layout.title.x, layout.title.y);
        let side_index = 0;
        while (is(side_index, "lower_than", layout.side_chips.length)) {
            const chip = layout.side_chips[side_index];
            const selected = is(chip.id, "equal_to", dock.ledger_side_filter ?? "any");
            draw_chip(this.ctx, chip.rect, chip.label, selected);
            side_index = side_index + 1;
        }
        let resource_index = 0;
        while (is(resource_index, "lower_than", layout.resource_chips.length)) {
            const chip = layout.resource_chips[resource_index];
            const selected = is(chip.id, "equal_to", dock.ledger_resource_filter ?? "any");
            draw_chip(this.ctx, chip.rect, chip.label, selected);
            resource_index = resource_index + 1;
        }
        this.ctx.fillStyle = "#9a8a78";
        this.ctx.font = "14px sans-serif";
        const header_y = layout.table.y;
        this.ctx.fillText("#", layout.table.x, header_y);
        this.ctx.fillText("side", layout.table.x + 44, header_y);
        this.ctx.fillText("good", layout.table.x + 108, header_y);
        this.ctx.fillText("operator", layout.table.x + 230, header_y);
        this.ctx.fillText("station", layout.table.x + 370, header_y);
        this.ctx.fillText("price", layout.table.x + 530, header_y);
        const line_count = lines.length;
        const empty_book = is(line_count, "equal_to", 0);
        if (empty_book) {
            this.ctx.fillStyle = "#6a5a48";
            this.ctx.fillText("no lines yet", layout.table.x, header_y + 32);
            this.ctx.restore();
            return;
        }
        let row_index = 0;
        let display_index = line_count;
        while (is(row_index, "lower_than", line_count)) {
            const line = lines[line_count - 1 - row_index];
            const row_y = header_y + 30 + row_index * layout.row_height;
            const row_is_below = is(row_y + layout.row_height, "larger_than", layout.table.y + layout.table.h);
            if (row_is_below) {
                break;
            }
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.fillText(String(display_index), layout.table.x, row_y);
            this.ctx.fillText(line.side, layout.table.x + 44, row_y);
            this.ctx.fillText(line.resource_id, layout.table.x + 108, row_y);
            this.ctx.fillText(rts2_ledger_operator_label(manager, line.operator_id), layout.table.x + 230, row_y);
            this.ctx.fillText(rts2_ledger_station_label(manager, line.station_id), layout.table.x + 370, row_y);
            this.ctx.fillText(line.snapped_price.toFixed(2), layout.table.x + 530, row_y);
            row_index = row_index + 1;
            display_index = display_index - 1;
        }
        this.ctx.restore();
    }
}
