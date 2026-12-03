import { is } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { market_ledger_source, market_shop_kind } from "./types";
import type {
    credit_type_supply_and_demand,
    market_agent_type,
    market_resource_id_type,
    market_world_type,
} from "./types";

function stock_quantity(agent: market_agent_type, resource_id: market_resource_id_type): number {
    for (const entry of agent.stocks) {
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return entry.quantity;
        }
    }
    return 0;
}

function agent_counts_as_team_shelf(agent: market_agent_type): boolean {
    const is_base = is(agent.shop_kind, "equal_to", market_shop_kind.base);
    if (is_base) {
        return true;
    }
    const is_transformer = is(agent.shop_kind, "equal_to", market_shop_kind.transformer);
    if (is_transformer) {
        return true;
    }
    return false;
}

function team_shelf_stock(world: market_world_type, store: market_agent_type, resource_id: market_resource_id_type): number {
    let total = 0;
    for (const agent of world.agents) {
        const same_team = is(agent.team_id, "equal_to", store.team_id);
        if (not(same_team)) {
            continue;
        }
        const counts_as_shelf = agent_counts_as_team_shelf(agent);
        if (not(counts_as_shelf)) {
            continue;
        }
        total = total + stock_quantity(agent, resource_id);
    }
    return total;
}

function filter_stock(
    world: market_world_type,
    store: market_agent_type,
    resource_id: market_resource_id_type,
    source: market_ledger_source,
): number {
    const source_is_station = is(source, "equal_to", market_ledger_source.station);
    if (source_is_station) {
        return stock_quantity(store, resource_id);
    }
    const source_is_team = is(source, "equal_to", market_ledger_source.team);
    if (source_is_team) {
        return team_shelf_stock(world, store, resource_id);
    }
    return 0;
}

export function supply_and_demand_price(
    world: market_world_type,
    store: market_agent_type,
    credit: credit_type_supply_and_demand,
    resource_id: market_resource_id_type,
): number {
    let supply = 0;
    for (const ledger_filter of credit.ledger_filters) {
        const scope_stock = filter_stock(world, store, resource_id, ledger_filter.source);
        supply = supply + scope_stock * ledger_filter.quantity;
    }
    const supply_is_below_zero = is(supply, "lower_than", 0);
    if (supply_is_below_zero) {
        supply = 0;
    }
    return 1 / (1 + supply);
}
