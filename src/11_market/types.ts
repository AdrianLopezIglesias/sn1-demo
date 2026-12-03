import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";

export type market_resource_id_type = rts2_resource_id_type;

export enum market_side {
    buy = "buy",
    sell = "sell",
}

export enum market_shop_kind {
    player = "player",
    base = "base",
    spawner = "spawner",
    transformer = "transformer",
    worker = "worker",
}

export enum market_visitor {
    same_team = "same_team",
    other_team = "other_team",
    any = "any",
}

export enum market_door {
    closed = "closed",
    free = "free",
    credit = "credit",
}

export enum market_credit_kind {
    fixed = "fixed",
    supply_and_demand = "supply_and_demand",
}

export enum market_ledger_source {
    station = "station",
    team = "team",
    map = "map",
}

export enum market_deny_reason {
    none = "none",
    missing_operator = "missing_operator",
    missing_station = "missing_station",
    no_matching_profile = "no_matching_profile",
    door_closed = "door_closed",
    operator_has_none = "operator_has_none",
    station_has_none = "station_has_none",
    station_has_no_space = "station_has_no_space",
    operator_has_no_space = "operator_has_no_space",
    credit_too_low = "credit_too_low",
}

export type market_team_id_type = string | "unowned";

export type market_fixed_price_row_type = {
    side: market_side;
    resource_id: market_resource_id_type;
    price: number;
};

export type credit_type_fixed = {
    kind: market_credit_kind.fixed;
    prices: market_fixed_price_row_type[];
};

export type market_ledger_filter_type = {
    source: market_ledger_source;
    quantity: number;
};

export type credit_type_supply_and_demand = {
    kind: market_credit_kind.supply_and_demand;
    ledger_filters: market_ledger_filter_type[];
};

export type market_credit_type = credit_type_fixed | credit_type_supply_and_demand;

export type market_profile_type = {
    visitors: market_visitor;
    resources: readonly market_resource_id_type[] | "all";
    door: market_door;
    credit: market_credit_type | "none";
    write: boolean;
};

export type market_stock_entry_type = {
    resource_id: market_resource_id_type;
    quantity: number;
};

export type market_agent_type = {
    id: number;
    team_id: market_team_id_type;
    shop_kind: market_shop_kind;
    good_will_credit: number;
    stocks: market_stock_entry_type[];
    maximum: number;
    profiles: market_profile_type[];
};

export type operation_intent_type = {
    operator_id: number;
    station_id: number;
    side: market_side;
    resource_id: market_resource_id_type;
};

export type ledger_query_criteria_type = {
    operator_id: number | "any";
    station_id: number | "any";
    side: market_side | "any";
    resource_id: market_resource_id_type | "any";
};

export type operation_quote_type = {
    allowed: boolean;
    deny_reason: market_deny_reason;
    door: market_door;
    available_quantity: number;
    current_price: number;
    write: boolean;
};

export type operation_line_type = {
    operator_id: number;
    station_id: number;
    side: market_side;
    resource_id: market_resource_id_type;
    quantity: number;
    snapped_price: number;
};

export type operations_ledger_type = operation_line_type[];

export type ledger_write_type = {
    written: boolean;
    deny_reason: market_deny_reason;
    line: operation_line_type;
};

export type market_stock_move_type = {
    agent_id: number;
    resource_id: market_resource_id_type;
    delta: number;
};

export type operation_resolution_type = {
    moved: boolean;
    deny_reason: market_deny_reason;
    snapped_price: number;
    written: boolean;
    stock_moves: market_stock_move_type[];
};

export type agent_score_type = {
    agent_id: number;
    store_id: number;
    credit: number;
};

export type market_world_type = {
    agents: market_agent_type[];
    operations_ledger: operations_ledger_type;
};
