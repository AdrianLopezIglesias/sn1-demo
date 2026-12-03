import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { query_operation_lines } from "./ledger";
import { market_credit_kind, market_door, market_side } from "./types";
import type {
    agent_score_type,
    market_agent_type,
    market_credit_type,
    market_fixed_price_row_type,
    market_profile_type,
    market_resource_id_type,
    market_world_type,
    operation_line_type,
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

function credit_profile_of(store: market_agent_type): market_profile_type | "none" {
    for (const profile of store.profiles) {
        const door_is_credit = is(profile.door, "equal_to", market_door.credit);
        if (door_is_credit) {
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
        const resource_matches = is(row.resource_id, "equal_to", resource_id);
        const row_matches = all_of(side_matches, resource_matches);
        if (row_matches) {
            return row.price;
        }
    }
    return "none";
}

function line_amount(credit_blob: market_credit_type, line: operation_line_type): number | "none" {
    if (credit_blob.kind === market_credit_kind.fixed) {
        return fixed_price_for(credit_blob.prices, line.side, line.resource_id);
    }
    return line.snapped_price;
}

function station_is_in_team_score(store: market_agent_type, station: market_agent_type | "none"): boolean {
    if (station === "none") {
        return false;
    }
    const team_is_different = is(station.team_id, "different_than", store.team_id);
    if (team_is_different) {
        return false;
    }
    const shop_is_different = is(station.shop_kind, "different_than", store.shop_kind);
    if (shop_is_different) {
        return false;
    }
    return true;
}

export function scoring_agent(world: market_world_type, agent_id: number, store_id: number): agent_score_type {
    const store = find_agent(world, store_id);
    if (store === "none") {
        return {
            agent_id,
            store_id,
            credit: 0,
        };
    }
    const credit_profile = credit_profile_of(store);
    if (credit_profile === "none") {
        return {
            agent_id,
            store_id,
            credit: 0,
        };
    }
    if (credit_profile.credit === "none") {
        return {
            agent_id,
            store_id,
            credit: store.good_will_credit,
        };
    }
    const credit_blob = credit_profile.credit;
    let credit = store.good_will_credit;
    const lines = query_operation_lines(world.operations_ledger, {
        operator_id: agent_id,
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    for (const line of lines) {
        const station = find_agent(world, line.station_id);
        const station_is_out_of_scope = not(station_is_in_team_score(store, station));
        if (station_is_out_of_scope) {
            continue;
        }
        const amount = line_amount(credit_blob, line);
        if (amount === "none") {
            continue;
        }
        const signed_amount = amount * line.quantity;
        const line_is_sell = is(line.side, "equal_to", market_side.sell);
        if (line_is_sell) {
            credit = credit + signed_amount;
            continue;
        }
        const line_is_buy = is(line.side, "equal_to", market_side.buy);
        if (line_is_buy) {
            credit = credit - signed_amount;
        }
    }
    return {
        agent_id,
        store_id,
        credit,
    };
}
