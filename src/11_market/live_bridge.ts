import type { entity_type } from "../01_types/entity";
import { explore_cost_resource_id } from "../07_data/identities/sight";
import { crafter_is_station } from "../03_helpers/rts2/rts2_crafter";
import { count_trade_in, count_trade_out } from "../03_helpers/rts2/rts2_trade_stats";
import { held_resource_amount } from "../03_helpers/rts2/rts2_desire";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rts2_resource_ids } from "../01_types/rts2/rts2_resource_id";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import { sim_config } from "../../sim_config";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_array, is_missing, is_number, is_string } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { stamp_base, stamp_spawner, stamp_transformer, stamp_worker } from "./catalog";
import { init_operations_ledger } from "./ledger";
import { quoting_operation } from "./quoting_operation";
import { resolve_operation } from "./resolve_operation";
import { scoring_agent } from "./scoring_agent";
import { market_side } from "./types";
import type { agent_score_type } from "./types";
import type {
    market_agent_type,
    market_resource_id_type,
    market_stock_entry_type,
    market_stock_move_type,
    market_team_id_type,
    market_world_type,
    operations_ledger_type,
} from "./types";

export function live_market_is_enabled(): boolean {
    const enabled = sim_config.rts2.market_system_enabled;
    return is(enabled, "equal_to", true);
}

function team_of(entity: entity_type): market_team_id_type {
    const team_id = get_property(entity, "components.team.id");
    if (is_string(team_id)) {
        return team_id;
    }
    const owner = get_property(entity, "components.controllable.owner");
    if (is_string(owner)) {
        return owner;
    }
    return "unowned";
}

function bag_stocks(entity: entity_type): market_stock_entry_type[] {
    const stocks: market_stock_entry_type[] = [];
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return stocks;
    }
    for (const resource_id of rts2_resource_ids) {
        // Curiosity is only spent on exploring: it is never stock to trade.
        if (resource_id === explore_cost_resource_id) {
            continue;
        }
        const quantity = get_property(bag, resource_id, 0);
        if (not(is_number(quantity))) {
            continue;
        }
        const quantity_is_empty = is(quantity, "lower_or_equal_than", 0);
        if (quantity_is_empty) {
            continue;
        }
        stocks.push({
            resource_id,
            quantity: Number(quantity),
        });
    }
    return stocks;
}

function snapshot_market_agent(entity: entity_type): market_agent_type | "none" {
    const team_id = team_of(entity);
    const generator = entity.components.rts2_mana_generator;
    if (not(is_missing(generator))) {
        return stamp_spawner(
            entity.id,
            team_id,
            generator.resource_id,
            [
                {
                    resource_id: generator.resource_id,
                    quantity: generator.stored,
                },
            ],
            generator.max_storage,
        );
    }
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return "none";
    }
    const stocks = bag_stocks(entity);
    const has_crafter = crafter_is_station(entity);
    const has_controllable = not(is_missing(entity, "components.controllable"));
    if (has_crafter) {
        if (not(has_controllable)) {
            return stamp_transformer(entity.id, team_id, stocks, bag.maximum);
        }
    }
    if (has_controllable) {
        return stamp_base(entity.id, team_id, stocks, bag.maximum);
    }
    return stamp_worker(entity.id, team_id, stocks, bag.maximum);
}

export function ensure_market_ledger(manager: entity_manager_definition): operations_ledger_type {
    const existing = manager.query(["market_ledger"])[0];
    if (not(is_missing(existing))) {
        const ledger = existing.components.market_ledger;
        if (not(is_missing(ledger))) {
            return ledger.operations_ledger;
        }
    }
    const holder = manager.spawn();
    const operations_ledger = init_operations_ledger();
    holder.components.market_ledger = {
        operations_ledger,
    };
    return operations_ledger;
}

function apply_stock_move(manager: entity_manager_definition, move: market_stock_move_type) {
    const entity = manager.get(move.agent_id);
    if (is_missing(entity)) {
        return;
    }
    // Each unit that moves is counted with its priority to her, read one unit at a time before the bag changes.
    const held_before = held_resource_amount(entity, move.resource_id);
    for (let step = 0; step < move.delta; step = step + 1) {
        count_trade_in(entity, move.resource_id, held_before + step);
    }
    for (let step = 0; step < -move.delta; step = step + 1) {
        count_trade_out(entity, move.resource_id, held_before - step);
    }
    const generator = entity.components.rts2_mana_generator;
    if (not(is_missing(generator))) {
        const resource_matches = is(generator.resource_id, "equal_to", move.resource_id);
        if (resource_matches) {
            let stored = generator.stored + move.delta;
            const stored_is_below_zero = is(stored, "lower_than", 0);
            if (stored_is_below_zero) {
                stored = 0;
            }
            generator.stored = stored;
            return;
        }
    }
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return;
    }
    const held = get_property(bag, move.resource_id, 0);
    let next_quantity = Number(held) + move.delta;
    if (not(is_number(held))) {
        next_quantity = move.delta;
    }
    const next_is_below_zero = is(next_quantity, "lower_than", 0);
    if (next_is_below_zero) {
        next_quantity = 0;
    }
    bag[move.resource_id] = next_quantity;
}

function agent_id_is_listed(agents: readonly market_agent_type[], agent_id: number): boolean {
    for (const agent of agents) {
        const is_this_agent = is(agent.id, "equal_to", agent_id);
        if (is_this_agent) {
            return true;
        }
    }
    return false;
}

export function snapshot_live_market_world(manager: entity_manager_definition): market_world_type {
    const agents: market_agent_type[] = [];
    const mana_entities = manager.query(["mana"]);
    for (const entity of mana_entities) {
        const agent = snapshot_market_agent(entity);
        if (agent === "none") {
            continue;
        }
        agents.push(agent);
    }
    const generator_entities = manager.query(["rts2_mana_generator"]);
    for (const entity of generator_entities) {
        const already_listed = agent_id_is_listed(agents, entity.id);
        if (already_listed) {
            continue;
        }
        const agent = snapshot_market_agent(entity);
        if (agent === "none") {
            continue;
        }
        agents.push(agent);
    }
    return {
        agents,
        operations_ledger: ensure_market_ledger(manager),
    };
}

export function live_scoring_agent(manager: entity_manager_definition, agent_id: number, store_id: number): agent_score_type {
    return scoring_agent(snapshot_live_market_world(manager), agent_id, store_id);
}

export enum live_market_run {
    not_a_market = "not_a_market",
    denied = "denied",
    moved = "moved",
}

export function live_buy_is_allowed(
    manager: entity_manager_definition,
    operator_id: number,
    station_id: number,
    resource_id: market_resource_id_type,
): boolean {
    const world = snapshot_live_market_world(manager);
    const quote = quoting_operation(world, {
        operator_id,
        station_id,
        side: market_side.buy,
        resource_id,
    });
    return is(quote.allowed, "equal_to", true);
}

export function run_live_market_ones(
    manager: entity_manager_definition,
    operator_entity: entity_type,
    station_entity: entity_type,
    side: market_side,
    resource_id: market_resource_id_type,
    amount: number,
): live_market_run {
    const operator = snapshot_market_agent(operator_entity);
    if (operator === "none") {
        return live_market_run.not_a_market;
    }
    const station = snapshot_market_agent(station_entity);
    if (station === "none") {
        return live_market_run.not_a_market;
    }
    const world = snapshot_live_market_world(manager);
    let remaining = amount;
    let moved_any = false;
    while (is(remaining, "larger_than", 0)) {
        const resolution = resolve_operation(world, {
            operator_id: operator.id,
            station_id: station.id,
            side,
            resource_id,
        });
        const did_not_move = is(resolution.moved, "equal_to", false);
        if (did_not_move) {
            if (moved_any) {
                return live_market_run.moved;
            }
            return live_market_run.denied;
        }
        for (const move of resolution.stock_moves) {
            apply_stock_move(manager, move);
        }
        remaining = remaining - 1;
        moved_any = true;
    }
    if (moved_any) {
        return live_market_run.moved;
    }
    return live_market_run.denied;
}

export function run_live_market_pick(manager: entity_manager_definition, unit: entity_type, source: entity_type): live_market_run {
    const cargo = get_property(unit, "components.goal.cargo");
    const generator = source.components.rts2_mana_generator;
    if (not(is_missing(generator))) {
        const requested_amount = cargo_amount(cargo, generator.resource_id);
        const nothing_requested = is(requested_amount, "lower_or_equal_than", 0);
        if (nothing_requested) {
            return live_market_run.denied;
        }
        return run_live_market_ones(manager, unit, source, market_side.buy, generator.resource_id, requested_amount);
    }
    const source_bag = source.components.mana;
    if (is_missing(source_bag)) {
        return live_market_run.not_a_market;
    }
    return run_live_market_cargo(manager, unit, source, market_side.buy, cargo);
}

export function run_live_market_drop(manager: entity_manager_definition, unit: entity_type, station: entity_type, cargo: unknown): live_market_run {
    return run_live_market_cargo(manager, unit, station, market_side.sell, cargo);
}

function run_live_market_cargo(
    manager: entity_manager_definition,
    unit: entity_type,
    station: entity_type,
    side: market_side,
    cargo: unknown,
): live_market_run {
    if (not(is_array(cargo))) {
        return live_market_run.not_a_market;
    }
    const operator = snapshot_market_agent(unit);
    if (operator === "none") {
        return live_market_run.not_a_market;
    }
    const store = snapshot_market_agent(station);
    if (store === "none") {
        return live_market_run.not_a_market;
    }
    let saw_moved = false;
    let saw_denied = false;
    for (const piece of cargo) {
        const resource_id = get_property(piece, "resource_id");
        const requested_amount = get_property(piece, "amount");
        if (not(is_number(requested_amount))) {
            continue;
        }
        if (not(is_string(resource_id))) {
            continue;
        }
        const market_run = run_live_market_ones(
            manager,
            unit,
            station,
            side,
            resource_id as rts2_resource_id_type,
            Number(requested_amount),
        );
        const run_is_not_a_market = is(market_run, "equal_to", live_market_run.not_a_market);
        if (run_is_not_a_market) {
            return live_market_run.not_a_market;
        }
        const run_moved = is(market_run, "equal_to", live_market_run.moved);
        if (run_moved) {
            saw_moved = true;
            continue;
        }
        saw_denied = true;
    }
    if (saw_moved) {
        return live_market_run.moved;
    }
    if (saw_denied) {
        return live_market_run.denied;
    }
    return live_market_run.not_a_market;
}

function cargo_amount(cargo: unknown, resource_id: rts2_resource_id_type): number {
    if (not(is_array(cargo))) {
        return 0;
    }
    for (const piece of cargo) {
        const piece_resource_id = get_property(piece, "resource_id");
        const resource_matches = is(piece_resource_id, "equal_to", resource_id);
        if (not(resource_matches)) {
            continue;
        }
        const requested_amount = get_property(piece, "amount");
        if (not(is_number(requested_amount))) {
            continue;
        }
        return Number(requested_amount);
    }
    return 0;
}
