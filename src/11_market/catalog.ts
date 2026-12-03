import { market_credit_kind, market_door, market_ledger_source, market_shop_kind, market_side, market_visitor } from "./types";
import type { market_agent_type, market_resource_id_type, market_stock_entry_type, market_team_id_type } from "./types";

export function stamp_worker(
    id: number,
    team_id: market_team_id_type,
    stocks: market_stock_entry_type[],
    maximum: number,
): market_agent_type {
    return {
        id,
        team_id,
        shop_kind: market_shop_kind.worker,
        good_will_credit: 0,
        stocks,
        maximum,
        profiles: [
            {
                visitors: market_visitor.any,
                resources: "all",
                door: market_door.closed,
                credit: "none",
                write: false,
            },
        ],
    };
}

export function stamp_base(
    id: number,
    team_id: market_team_id_type,
    stocks: market_stock_entry_type[],
    maximum: number,
): market_agent_type {
    return {
        id,
        team_id,
        shop_kind: market_shop_kind.base,
        good_will_credit: 0,
        stocks,
        maximum,
        profiles: [
            {
                visitors: market_visitor.same_team,
                resources: "all",
                door: market_door.credit,
                credit: {
                    kind: market_credit_kind.supply_and_demand,
                    ledger_filters: [
                        {
                            source: market_ledger_source.station,
                            quantity: 1,
                        },
                    ],
                },
                write: true,
            },
            {
                visitors: market_visitor.other_team,
                resources: "all",
                door: market_door.closed,
                credit: "none",
                write: false,
            },
        ],
    };
}

export function stamp_transformer(
    id: number,
    team_id: market_team_id_type,
    stocks: market_stock_entry_type[],
    maximum: number,
): market_agent_type {
    return {
        id,
        team_id,
        shop_kind: market_shop_kind.transformer,
        good_will_credit: 0,
        stocks,
        maximum,
        profiles: [
            {
                visitors: market_visitor.any,
                resources: ["water", "hot_water"],
                door: market_door.credit,
                credit: {
                    kind: market_credit_kind.fixed,
                    prices: [
                        {
                            side: market_side.sell,
                            resource_id: "water",
                            price: 1,
                        },
                        {
                            side: market_side.buy,
                            resource_id: "hot_water",
                            price: 1,
                        },
                    ],
                },
                write: true,
            },
        ],
    };
}

export function stamp_spawner(
    id: number,
    team_id: market_team_id_type,
    resource_id: market_resource_id_type,
    stocks: market_stock_entry_type[],
    maximum: number,
): market_agent_type {
    return {
        id,
        team_id,
        shop_kind: market_shop_kind.spawner,
        good_will_credit: 0,
        stocks,
        maximum,
        profiles: [
            {
                visitors: market_visitor.any,
                resources: [resource_id],
                door: market_door.free,
                credit: "none",
                write: false,
            },
        ],
    };
}
