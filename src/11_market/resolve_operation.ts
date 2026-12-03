import { is } from "../03_helpers/sn1/is";
import { add_operation_line } from "./ledger";
import { quoting_operation } from "./quoting_operation";
import { market_deny_reason, market_side } from "./types";
import type {
    market_agent_type,
    market_resource_id_type,
    market_stock_move_type,
    market_world_type,
    operation_intent_type,
    operation_resolution_type,
} from "./types";

function find_agent(world: market_world_type, agent_id: number): market_agent_type | "none" {
    for (const agent of world.agents) {
        const is_this_agent = is(agent.id, "equal_to", agent_id);
        if (is_this_agent) {
            return agent;
        }
    }
    return "none";
}

function apply_stock(agent: market_agent_type, resource_id: market_resource_id_type, delta: number) {
    for (const entry of agent.stocks) {
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            entry.quantity = entry.quantity + delta;
            return;
        }
    }
    agent.stocks.push({
        resource_id,
        quantity: delta,
    });
}

export function resolve_operation(world: market_world_type, intent: operation_intent_type): operation_resolution_type {
    const quote = quoting_operation(world, intent);
    const quote_is_denied = is(quote.allowed, "equal_to", false);
    if (quote_is_denied) {
        return {
            moved: false,
            deny_reason: quote.deny_reason,
            snapped_price: quote.current_price,
            written: false,
            stock_moves: [],
        };
    }
    const operator = find_agent(world, intent.operator_id);
    if (operator === "none") {
        return {
            moved: false,
            deny_reason: market_deny_reason.missing_operator,
            snapped_price: quote.current_price,
            written: false,
            stock_moves: [],
        };
    }
    const station = find_agent(world, intent.station_id);
    if (station === "none") {
        return {
            moved: false,
            deny_reason: market_deny_reason.missing_station,
            snapped_price: quote.current_price,
            written: false,
            stock_moves: [],
        };
    }
    let giver = operator;
    let receiver = station;
    const side_is_buy = is(intent.side, "equal_to", market_side.buy);
    if (side_is_buy) {
        giver = station;
        receiver = operator;
    }
    apply_stock(giver, intent.resource_id, -1);
    apply_stock(receiver, intent.resource_id, 1);
    const stock_moves: market_stock_move_type[] = [
        {
            agent_id: giver.id,
            resource_id: intent.resource_id,
            delta: -1,
        },
        {
            agent_id: receiver.id,
            resource_id: intent.resource_id,
            delta: 1,
        },
    ];
    let written = false;
    if (quote.write) {
        add_operation_line(world.operations_ledger, {
            operator_id: intent.operator_id,
            station_id: intent.station_id,
            side: intent.side,
            resource_id: intent.resource_id,
            quantity: 1,
            snapped_price: quote.current_price,
        });
        written = true;
    }
    return {
        moved: true,
        deny_reason: market_deny_reason.none,
        snapped_price: quote.current_price,
        written,
        stock_moves,
    };
}
