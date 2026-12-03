import type { system_type } from "../02_engine/tick_engine";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rts2_resource_ids } from "../01_types/rts2/rts2_resource_id";
import { get_rts2_resource } from "../07_data/resources/resource_catalog";
import { rts2_base_rows } from "../03_helpers/rts2/rts2_base_rows";
import { rts2_board_layout, rts2_board_tab_of } from "../03_helpers/rts2/rts2_board_layout";
import { rts2_unit_rows } from "../03_helpers/rts2/rts2_unit_rows";
import { rts2_main_view_of } from "../03_helpers/rts2/rts2_view_switch_layout";
import { firm_market_is_running } from "../03_helpers/rts2/rts2_economy";
import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_missing, is_number } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { stamp_worker } from "../11_market/catalog";
import { snapshot_live_market_world } from "../11_market/live_bridge";
import { quoting_operation } from "../11_market/quoting_operation";
import { scoring_agent } from "../11_market/scoring_agent";
import { market_side } from "../11_market/types";
import type { market_agent_type, market_world_type, operation_line_type } from "../11_market/types";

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

function resource_label(resource_id: string): string {
    const definition = get_rts2_resource(resource_id);
    if (is_missing(definition)) {
        return resource_id;
    }
    return definition.name;
}

function location_name(manager: entity_manager_definition, base_id: number): string {
    const rows = rts2_base_rows(manager);
    let row_index = 0;
    while (is(row_index, "lower_than", rows.length)) {
        const row = rows[row_index];
        const is_this_base = is(row.base_id, "equal_to", base_id);
        if (is_this_base) {
            return row.name;
        }
        row_index = row_index + 1;
    }
    return `base ${base_id}`;
}

function find_store(world: market_world_type, store_id: number): market_agent_type | "none" {
    let agent_index = 0;
    while (is(agent_index, "lower_than", world.agents.length)) {
        const agent = world.agents[agent_index];
        const is_this_store = is(agent.id, "equal_to", store_id);
        if (is_this_store) {
            return agent;
        }
        agent_index = agent_index + 1;
    }
    return "none";
}

type resource_board_row_type = {
    resource_id: string;
    price: number;
    buy_quantity: number;
    sell_quantity: number;
    heat: number;
};

function trade_counts_for_station(
    lines: readonly operation_line_type[],
    station_id: number,
): { buy_quantity: number; sell_quantity: number }[] {
    const counts: { buy_quantity: number; sell_quantity: number }[] = [];
    let resource_index = 0;
    while (is(resource_index, "lower_than", rts2_resource_ids.length)) {
        counts.push({
            buy_quantity: 0,
            sell_quantity: 0,
        });
        resource_index = resource_index + 1;
    }
    let line_index = 0;
    while (is(line_index, "lower_than", lines.length)) {
        const line = lines[line_index];
        const station_is_different = is(line.station_id, "different_than", station_id);
        if (station_is_different) {
            line_index = line_index + 1;
            continue;
        }
        let matching_resource_index = 0;
        let found_resource = false;
        while (is(matching_resource_index, "lower_than", rts2_resource_ids.length)) {
            const resource_matches = is(line.resource_id, "equal_to", rts2_resource_ids[matching_resource_index]);
            if (resource_matches) {
                found_resource = true;
                break;
            }
            matching_resource_index = matching_resource_index + 1;
        }
        if (not(found_resource)) {
            line_index = line_index + 1;
            continue;
        }
        const line_is_buy = is(line.side, "equal_to", market_side.buy);
        if (line_is_buy) {
            counts[matching_resource_index].buy_quantity = counts[matching_resource_index].buy_quantity + line.quantity;
        }
        const line_is_sell = is(line.side, "equal_to", market_side.sell);
        if (line_is_sell) {
            counts[matching_resource_index].sell_quantity = counts[matching_resource_index].sell_quantity + line.quantity;
        }
        line_index = line_index + 1;
    }
    return counts;
}

function insert_resource_row_by_heat(rows: resource_board_row_type[], row: resource_board_row_type) {
    let insert_at = rows.length;
    let row_index = 0;
    while (is(row_index, "lower_than", rows.length)) {
        const listed_is_cooler = is(rows[row_index].heat, "lower_than", row.heat);
        if (listed_is_cooler) {
            insert_at = row_index;
            break;
        }
        row_index = row_index + 1;
    }
    rows.splice(insert_at, 0, row);
}

function world_with_visitor(world: market_world_type, store: market_agent_type): market_world_type {
    const visitor = stamp_worker(-1, store.team_id, [], 1);
    const agents: market_agent_type[] = [];
    let agent_index = 0;
    while (is(agent_index, "lower_than", world.agents.length)) {
        agents.push(world.agents[agent_index]);
        agent_index = agent_index + 1;
    }
    agents.push(visitor);
    return {
        agents,
        operations_ledger: world.operations_ledger,
    };
}

export class draw_rts2_board_system_definition implements system_type {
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
        const board_is_closed = is(main_view, "different_than", "board");
        if (board_is_closed) {
            return;
        }
        const layout = rts2_board_layout(this.ctx.canvas.width, this.ctx.canvas.height);
        const board_tab = rts2_board_tab_of(dock.board_tab);
        this.ctx.save();
        this.ctx.fillStyle = "rgba(12, 10, 9, 0.96)";
        this.ctx.fillRect(layout.panel.x, layout.panel.y, layout.panel.w, layout.panel.h);
        let tab_index = 0;
        while (is(tab_index, "lower_than", layout.tab_chips.length)) {
            const chip = layout.tab_chips[tab_index];
            const selected = is(chip.id, "equal_to", board_tab);
            draw_chip(this.ctx, chip.rect, chip.label, selected);
            tab_index = tab_index + 1;
        }
        const location_id = dock.selected_base_id;
        const last_chip = layout.tab_chips[layout.tab_chips.length - 1];
        const firm_is_on = firm_market_is_running();
        const location_is_ready = is_number(location_id);
        const score_can_draw = all_of(firm_is_on, location_is_ready, not(is_missing(last_chip)));
        if (score_can_draw) {
            const chip = last_chip;
            if (not(is_missing(chip))) {
                const shop = manager.get(Number(location_id));
                let shop_credits = 0;
                if (not(is_missing(shop))) {
                    const listed_credits = get_property(shop, "components.firm_wallet.credits", 0);
                    if (is_number(listed_credits)) {
                        shop_credits = Number(listed_credits);
                    }
                }
                this.ctx.fillStyle = "#9a8a78";
                this.ctx.font = "14px sans-serif";
                this.ctx.textAlign = "left";
                this.ctx.textBaseline = "middle";
                this.ctx.fillText(
                    "current_score: " + shop_credits.toFixed(2),
                    chip.rect.x + chip.rect.w + 16,
                    chip.rect.y + chip.rect.h / 2,
                );
            }
        }
        const location_is_missing = not(is_number(location_id));
        if (location_is_missing) {
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.font = "14px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "top";
            this.ctx.fillText("select a location on the right dock", layout.table.x, layout.table.y);
            this.ctx.restore();
            return;
        }
        const world = snapshot_live_market_world(manager);
        const store = find_store(world, location_id);
        if (store === "none") {
            this.ctx.fillStyle = "#9a8a78";
            this.ctx.font = "14px sans-serif";
            this.ctx.textAlign = "left";
            this.ctx.textBaseline = "top";
            this.ctx.fillText("select a location on the right dock", layout.table.x, layout.table.y);
            this.ctx.restore();
            return;
        }
        this.ctx.fillStyle = "#9a8a78";
        this.ctx.font = "14px sans-serif";
        this.ctx.textAlign = "left";
        this.ctx.textBaseline = "top";
        this.ctx.fillText(location_name(manager, location_id), layout.table.x, layout.table.y);
        const header_y = layout.table.y + 28;
        const workers_tab_is_open = is(board_tab, "equal_to", "workers");
        if (workers_tab_is_open) {
            this.draw_workers(manager, world, location_id, layout.table.x, header_y, layout.table.y + layout.table.h, layout.row_height);
            this.ctx.restore();
            return;
        }
        this.draw_resources(world, store, layout.table.x, header_y, layout.table.y + layout.table.h, layout.row_height);
        this.ctx.restore();
    }

    private draw_resources(
        world: market_world_type,
        store: market_agent_type,
        table_x: number,
        header_y: number,
        table_bottom: number,
        row_height: number,
    ) {
        const quote_world = world_with_visitor(world, store);
        const trade_counts = trade_counts_for_station(world.operations_ledger, store.id);
        const rows: resource_board_row_type[] = [];
        let resource_index = 0;
        while (is(resource_index, "lower_than", rts2_resource_ids.length)) {
            const resource_id = rts2_resource_ids[resource_index];
            const quote = quoting_operation(quote_world, {
                operator_id: -1,
                station_id: store.id,
                side: market_side.sell,
                resource_id,
            });
            const buy_quantity = trade_counts[resource_index].buy_quantity;
            const sell_quantity = trade_counts[resource_index].sell_quantity;
            insert_resource_row_by_heat(rows, {
                resource_id,
                price: quote.current_price,
                buy_quantity,
                sell_quantity,
                heat: buy_quantity + sell_quantity,
            });
            resource_index = resource_index + 1;
        }
        this.ctx.fillStyle = "#9a8a78";
        this.ctx.fillText("resource", table_x, header_y);
        this.ctx.fillText("price", table_x + 240, header_y);
        this.ctx.fillText("buys", table_x + 320, header_y);
        this.ctx.fillText("drops", table_x + 400, header_y);
        let row_index = 0;
        while (is(row_index, "lower_than", rows.length)) {
            const row = rows[row_index];
            const row_y = header_y + 30 + row_index * row_height;
            const row_is_below = is(row_y + row_height, "larger_than", table_bottom);
            if (row_is_below) {
                break;
            }
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.fillText(resource_label(row.resource_id), table_x, row_y);
            this.ctx.fillText(row.price.toFixed(2), table_x + 240, row_y);
            this.ctx.fillText(String(row.buy_quantity), table_x + 320, row_y);
            this.ctx.fillText(String(row.sell_quantity), table_x + 400, row_y);
            row_index = row_index + 1;
        }
    }

    private draw_workers(
        manager: entity_manager_definition,
        world: market_world_type,
        store_id: number,
        table_x: number,
        header_y: number,
        table_bottom: number,
        row_height: number,
    ) {
        const rows = rts2_unit_rows(manager);
        this.ctx.fillStyle = "#9a8a78";
        this.ctx.fillText("worker", table_x, header_y);
        this.ctx.fillText("score", table_x + 280, header_y);
        let row_index = 0;
        while (is(row_index, "lower_than", rows.length)) {
            const row = rows[row_index];
            const row_y = header_y + 30 + row_index * row_height;
            const row_is_below = is(row_y + row_height, "larger_than", table_bottom);
            if (row_is_below) {
                break;
            }
            const score = scoring_agent(world, row.unit_id, store_id);
            this.ctx.fillStyle = "#f0e6d4";
            this.ctx.fillText(`worker ${row.unit_id}`, table_x, row_y);
            this.ctx.fillText(score.credit.toFixed(2), table_x + 280, row_y);
            row_index = row_index + 1;
        }
    }
}
