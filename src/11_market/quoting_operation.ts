import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { scoring_agent } from "./scoring_agent";
import { supply_and_demand_price } from "./supply_and_demand";
import { market_credit_kind, market_deny_reason, market_door, market_shop_kind, market_side, market_visitor } from "./types";
import type {
    market_agent_type,
    market_fixed_price_row_type,
    market_profile_type,
    market_resource_id_type,
    market_world_type,
    operation_intent_type,
    operation_quote_type,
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

function stock_quantity(agent: market_agent_type, resource_id: market_resource_id_type): number {
    for (const entry of agent.stocks) {
        const is_this_resource = is(entry.resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return entry.quantity;
        }
    }
    return 0;
}

function bag_held(agent: market_agent_type): number {
    let held = 0;
    for (const entry of agent.stocks) {
        held = held + entry.quantity;
    }
    return held;
}

function bag_space(agent: market_agent_type): number {
    let capacity = agent.maximum;
    const station_is_transformer = is(agent.shop_kind, "equal_to", market_shop_kind.transformer);
    if (station_is_transformer) {
        capacity = capacity - 1;
        const capacity_is_below_zero = is(capacity, "lower_than", 0);
        if (capacity_is_below_zero) {
            capacity = 0;
        }
    }
    let space = capacity - bag_held(agent);
    const space_is_below_zero = is(space, "lower_than", 0);
    if (space_is_below_zero) {
        space = 0;
    }
    return space;
}

function visitor_matches(operator: market_agent_type, station: market_agent_type, visitors: market_visitor): boolean {
    const visitors_are_any = is(visitors, "equal_to", market_visitor.any);
    if (visitors_are_any) {
        return true;
    }
    const station_is_unowned = is(station.team_id, "equal_to", "unowned");
    if (station_is_unowned) {
        return false;
    }
    const teams_are_the_same = is(operator.team_id, "equal_to", station.team_id);
    const visitors_are_same_team = is(visitors, "equal_to", market_visitor.same_team);
    if (visitors_are_same_team) {
        return teams_are_the_same;
    }
    const visitors_are_other_team = is(visitors, "equal_to", market_visitor.other_team);
    if (visitors_are_other_team) {
        return not(teams_are_the_same);
    }
    return false;
}

function resource_matches(profile: market_profile_type, resource_id: market_resource_id_type): boolean {
    if (profile.resources === "all") {
        return true;
    }
    for (const profile_resource_id of profile.resources) {
        const is_this_resource = is(profile_resource_id, "equal_to", resource_id);
        if (is_this_resource) {
            return true;
        }
    }
    return false;
}

function matching_profile(
    operator: market_agent_type,
    station: market_agent_type,
    resource_id: market_resource_id_type,
): market_profile_type | "none" {
    for (const profile of station.profiles) {
        const visitor_is_ok = visitor_matches(operator, station, profile.visitors);
        const resource_is_ok = resource_matches(profile, resource_id);
        const profile_matches = all_of(visitor_is_ok, resource_is_ok);
        if (profile_matches) {
            return profile;
        }
    }
    return "none";
}

function fixed_price_for(
    prices: readonly market_fixed_price_row_type[],
    side: market_side,
    resource_id: market_resource_id_type,
): number | "none" {
    for (const row of prices) {
        const side_matches = is(row.side, "equal_to", side);
        const resource_matches_row = is(row.resource_id, "equal_to", resource_id);
        const row_matches = all_of(side_matches, resource_matches_row);
        if (row_matches) {
            return row.price;
        }
    }
    return "none";
}

function current_price_for(
    world: market_world_type,
    station: market_agent_type,
    profile: market_profile_type,
    side: market_side,
    resource_id: market_resource_id_type,
): number {
    const door_is_free = is(profile.door, "equal_to", market_door.free);
    if (door_is_free) {
        return 0;
    }
    const door_is_closed = is(profile.door, "equal_to", market_door.closed);
    if (door_is_closed) {
        return 0;
    }
    if (profile.credit === "none") {
        return 0;
    }
    if (profile.credit.kind === market_credit_kind.fixed) {
        const rate = fixed_price_for(profile.credit.prices, side, resource_id);
        if (rate === "none") {
            return 0;
        }
        return rate;
    }
    if (profile.credit.kind === market_credit_kind.supply_and_demand) {
        return supply_and_demand_price(world, station, profile.credit, resource_id);
    }
    return 0;
}

function denied_quote(
    deny_reason: market_deny_reason,
    door: market_door,
    current_price: number,
    write: boolean,
): operation_quote_type {
    return {
        allowed: false,
        deny_reason,
        door,
        available_quantity: 0,
        current_price,
        write,
    };
}

export function quoting_operation(world: market_world_type, intent: operation_intent_type): operation_quote_type {
    const operator = find_agent(world, intent.operator_id);
    if (operator === "none") {
        return denied_quote(market_deny_reason.missing_operator, market_door.closed, 0, false);
    }
    const station = find_agent(world, intent.station_id);
    if (station === "none") {
        return denied_quote(market_deny_reason.missing_station, market_door.closed, 0, false);
    }
    const profile = matching_profile(operator, station, intent.resource_id);
    if (profile === "none") {
        return denied_quote(market_deny_reason.no_matching_profile, market_door.closed, 0, false);
    }
    const current_price = current_price_for(world, station, profile, intent.side, intent.resource_id);
    const door_is_closed = is(profile.door, "equal_to", market_door.closed);
    if (door_is_closed) {
        return denied_quote(market_deny_reason.door_closed, profile.door, current_price, profile.write);
    }
    const side_is_sell = is(intent.side, "equal_to", market_side.sell);
    const operator_stock = stock_quantity(operator, intent.resource_id);
    const station_stock = stock_quantity(station, intent.resource_id);
    const operator_space = bag_space(operator);
    const station_space = bag_space(station);
    let available_quantity = 0;
    if (side_is_sell) {
        available_quantity = operator_stock;
        const station_space_is_smaller = is(station_space, "lower_than", available_quantity);
        if (station_space_is_smaller) {
            available_quantity = station_space;
        }
    }
    const side_is_buy = is(intent.side, "equal_to", market_side.buy);
    if (side_is_buy) {
        available_quantity = station_stock;
        const operator_space_is_smaller = is(operator_space, "lower_than", available_quantity);
        if (operator_space_is_smaller) {
            available_quantity = operator_space;
        }
    }
    const available_is_empty = is(available_quantity, "lower_or_equal_than", 0);
    if (available_is_empty) {
        if (side_is_sell) {
            const operator_has_none = is(operator_stock, "lower_or_equal_than", 0);
            if (operator_has_none) {
                return denied_quote(market_deny_reason.operator_has_none, profile.door, current_price, profile.write);
            }
            return denied_quote(market_deny_reason.station_has_no_space, profile.door, current_price, profile.write);
        }
        const station_has_none = is(station_stock, "lower_or_equal_than", 0);
        if (station_has_none) {
            return denied_quote(market_deny_reason.station_has_none, profile.door, current_price, profile.write);
        }
        return denied_quote(market_deny_reason.operator_has_no_space, profile.door, current_price, profile.write);
    }
    const door_is_credit = is(profile.door, "equal_to", market_door.credit);
    const buy_needs_credit = all_of(door_is_credit, side_is_buy);
    if (buy_needs_credit) {
        const score = scoring_agent(world, intent.operator_id, intent.station_id);
        const credit_is_under_price = is(score.credit, "lower_than", current_price);
        if (credit_is_under_price) {
            return denied_quote(market_deny_reason.credit_too_low, profile.door, current_price, profile.write);
        }
    }
    return {
        allowed: true,
        deny_reason: market_deny_reason.none,
        door: profile.door,
        available_quantity,
        current_price,
        write: profile.write,
    };
}
