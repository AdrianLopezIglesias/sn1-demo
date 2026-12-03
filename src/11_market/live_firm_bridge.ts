import type { entity_type } from "../01_types/entity";
import { explore_cost_resource_id } from "../07_data/identities/sight";
import type { entity_manager_definition } from "../02_engine/entity_manager";
import { rts2_resource_ids } from "../01_types/rts2/rts2_resource_id";
import type { rts2_resource_id_type } from "../01_types/rts2/rts2_resource_id";
import { all_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_array, is_missing, is_number, is_string } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { ensure_market_ledger, live_market_run } from "./live_bridge";
import { count_trade_in, count_trade_out } from "../03_helpers/rts2/rts2_trade_stats";
import { held_resource_amount } from "../03_helpers/rts2/rts2_desire";
import {
    firm_actor_kind,
    firm_starting_shop_credits,
    firm_starting_worker_credits,
} from "./firm_types";
import type { firm_actor_type, firm_buy_offer_type, firm_world_type } from "./firm_types";
import { fill_shop_buy, fill_shop_sell, init_firm_world } from "./firm";
import { firm_recipe_for } from "./firm_recipes";
import type { market_resource_id_type } from "./types";

function bag_stocks(entity: entity_type): { resource_id: rts2_resource_id_type; quantity: number }[] {
    const stocks: { resource_id: rts2_resource_id_type; quantity: number }[] = [];
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return stocks;
    }
    let resource_index = 0;
    while (is(resource_index, "lower_than", rts2_resource_ids.length)) {
        const resource_id = rts2_resource_ids[resource_index];
        // Curiosity is only spent on exploring: it is never stock to trade.
        if (resource_id === explore_cost_resource_id) {
            resource_index = resource_index + 1;
            continue;
        }
        const quantity = get_property(bag, resource_id, 0);
        if (not(is_number(quantity))) {
            resource_index = resource_index + 1;
            continue;
        }
        const quantity_is_empty = is(quantity, "lower_or_equal_than", 0);
        if (quantity_is_empty) {
            resource_index = resource_index + 1;
            continue;
        }
        stocks.push({
            resource_id,
            quantity: Number(quantity),
        });
        resource_index = resource_index + 1;
    }
    return stocks;
}

function copy_buy_offers(offers: firm_buy_offer_type[]): firm_buy_offer_type[] {
    const copied: firm_buy_offer_type[] = [];
    let offer_index = 0;
    while (is(offer_index, "lower_than", offers.length)) {
        const offer = offers[offer_index];
        copied.push({
            resource_id: offer.resource_id,
            price: offer.price,
            quantity: offer.quantity,
            ticks_unfilled: offer.ticks_unfilled,
        });
        offer_index = offer_index + 1;
    }
    return copied;
}

export function ensure_firm_wallet(entity: entity_type, credits: number) {
    const wallet = entity.components.firm_wallet;
    if (not(is_missing(wallet))) {
        return;
    }
    entity.components.firm_wallet = {
        credits,
    };
}

export function ensure_firm_shop_book(entity: entity_type) {
    const book = entity.components.firm_shop;
    if (not(is_missing(book))) {
        return;
    }
    entity.components.firm_shop = {
        buy_offers: [],
        paid_prices: [],
        output_asks: [],
        last_produce_cost: [],
    };
}

function entity_is_shop_base(entity: entity_type): boolean {
    const has_controllable = not(is_missing(entity, "components.controllable"));
    if (not(has_controllable)) {
        return false;
    }
    const has_bag = not(is_missing(entity, "components.mana"));
    if (not(has_bag)) {
        return false;
    }
    const is_converting = not(is_missing(entity, "components.controllable.conversion"));
    if (is_converting) {
        return false;
    }
    const socket_kind = get_property(entity, "components.rts2_socket.kind");
    if (is_string(socket_kind)) {
        const socket_is_base = is(socket_kind, "equal_to", "base");
        if (not(socket_is_base)) {
            return false;
        }
    }
    return true;
}

function entity_is_firm_worker(entity: entity_type): boolean {
    const has_bag = not(is_missing(entity, "components.mana"));
    if (not(has_bag)) {
        return false;
    }
    const has_team = not(is_missing(entity, "components.team"));
    if (not(has_team)) {
        return false;
    }
    const is_base = not(is_missing(entity, "components.controllable"));
    if (is_base) {
        return false;
    }
    return true;
}

export function load_live_firm_world(manager: entity_manager_definition): firm_world_type {
    const actors: firm_actor_type[] = [];
    const bases = manager.query(["controllable", "mana"]);
    let base_index = 0;
    while (is(base_index, "lower_than", bases.length)) {
        const base = bases[base_index];
        const is_shop = entity_is_shop_base(base);
        if (not(is_shop)) {
            base_index = base_index + 1;
            continue;
        }
        ensure_firm_wallet(base, firm_starting_shop_credits);
        ensure_firm_shop_book(base);
        const wallet = base.components.firm_wallet;
        const book = base.components.firm_shop;
        if (is_missing(wallet)) {
            base_index = base_index + 1;
            continue;
        }
        if (is_missing(book)) {
            base_index = base_index + 1;
            continue;
        }
        actors.push({
            id: base.id,
            kind: firm_actor_kind.shop,
            credits: wallet.credits,
            stocks: bag_stocks(base),
            buy_offers: copy_buy_offers(book.buy_offers),
            paid_prices: [...book.paid_prices],
            output_asks: [...book.output_asks],
            last_produce_cost: [...book.last_produce_cost],
        });
        base_index = base_index + 1;
    }
    const bodies = manager.query(["team", "mana"]);
    let body_index = 0;
    while (is(body_index, "lower_than", bodies.length)) {
        const body = bodies[body_index];
        const is_worker = entity_is_firm_worker(body);
        if (not(is_worker)) {
            body_index = body_index + 1;
            continue;
        }
        ensure_firm_wallet(body, firm_starting_worker_credits);
        const wallet = body.components.firm_wallet;
        if (is_missing(wallet)) {
            body_index = body_index + 1;
            continue;
        }
        actors.push({
            id: body.id,
            kind: firm_actor_kind.worker,
            credits: wallet.credits,
            stocks: bag_stocks(body),
            buy_offers: [],
            paid_prices: [],
            output_asks: [],
            last_produce_cost: [],
        });
        body_index = body_index + 1;
    }
    const world = init_firm_world(actors);
    world.operations_ledger = ensure_market_ledger(manager);
    return world;
}

function write_stocks_to_bag(entity: entity_type, actor: firm_actor_type) {
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return;
    }
    let stock_index = 0;
    while (is(stock_index, "lower_than", actor.stocks.length)) {
        const entry = actor.stocks[stock_index];
        bag[entry.resource_id] = entry.quantity;
        stock_index = stock_index + 1;
    }
}

export function save_live_firm_world(manager: entity_manager_definition, world: firm_world_type) {
    let actor_index = 0;
    while (is(actor_index, "lower_than", world.actors.length)) {
        const actor = world.actors[actor_index];
        const entity = manager.get(actor.id);
        if (is_missing(entity)) {
            actor_index = actor_index + 1;
            continue;
        }
        const is_shop = is(actor.kind, "equal_to", firm_actor_kind.shop);
        if (is_shop) {
            ensure_firm_wallet(entity, firm_starting_shop_credits);
            ensure_firm_shop_book(entity);
            const wallet = entity.components.firm_wallet;
            const book = entity.components.firm_shop;
            if (not(is_missing(wallet))) {
                wallet.credits = actor.credits;
            }
            if (not(is_missing(book))) {
                book.buy_offers = copy_buy_offers(actor.buy_offers);
                book.paid_prices = [...actor.paid_prices];
                book.output_asks = [...actor.output_asks];
                book.last_produce_cost = [...actor.last_produce_cost];
            }
            write_stocks_to_bag(entity, actor);
            actor_index = actor_index + 1;
            continue;
        }
        ensure_firm_wallet(entity, firm_starting_worker_credits);
        const wallet = entity.components.firm_wallet;
        if (not(is_missing(wallet))) {
            wallet.credits = actor.credits;
        }
        write_stocks_to_bag(entity, actor);
        actor_index = actor_index + 1;
    }
}

export function run_live_firm_pick(manager: entity_manager_definition, unit: entity_type, source: entity_type): live_market_run {
    const source_is_shop = entity_is_shop_base(source);
    if (not(source_is_shop)) {
        return live_market_run.not_a_market;
    }
    let resource_id: market_resource_id_type | "none" = "none";
    const goal_resource_id = get_property(unit, "components.goal.resource_id");
    if (is_string(goal_resource_id)) {
        resource_id = goal_resource_id as market_resource_id_type;
    }
    const cargo = get_property(unit, "components.goal.cargo");
    const resource_is_missing = is(resource_id, "equal_to", "none");
    const cargo_is_ready = is_array(cargo);
    if (all_of(resource_is_missing, cargo_is_ready)) {
        const first_id = get_property(cargo[0], "resource_id");
        if (is_string(first_id)) {
            resource_id = first_id as market_resource_id_type;
        }
    }
    if (resource_id === "none") {
        return live_market_run.denied;
    }
    const recipe = firm_recipe_for(resource_id);
    if (recipe === "none") {
        return live_market_run.denied;
    }
    const world = load_live_firm_world(manager);
    // Her stats count the bought unit with its priority to her, read before the bag is rewritten.
    const held_before = held_resource_amount(unit, resource_id);
    const fill = fill_shop_sell(world, source.id, unit.id, resource_id);
    save_live_firm_world(manager, world);
    if (fill.moved) {
        count_trade_in(unit, resource_id, held_before);
        return live_market_run.moved;
    }
    return live_market_run.denied;
}

export function run_live_firm_drop(
    manager: entity_manager_definition,
    unit: entity_type,
    station: entity_type,
    cargo: unknown,
): live_market_run {
    const station_is_shop = entity_is_shop_base(station);
    if (not(station_is_shop)) {
        return live_market_run.not_a_market;
    }
    if (not(is_array(cargo))) {
        return live_market_run.not_a_market;
    }
    const world = load_live_firm_world(manager);
    let saw_moved = false;
    let saw_denied = false;
    let piece_index = 0;
    while (is(piece_index, "lower_than", cargo.length)) {
        const piece = cargo[piece_index];
        const resource_id = get_property(piece, "resource_id");
        const amount = get_property(piece, "amount");
        if (not(is_string(resource_id))) {
            piece_index = piece_index + 1;
            continue;
        }
        if (not(is_number(amount))) {
            piece_index = piece_index + 1;
            continue;
        }
        let remaining = Number(amount);
        // Her bag is only rewritten at the save below, so each sold unit's priority is read off a running count.
        let held_now = held_resource_amount(unit, resource_id as string);
        while (is(remaining, "larger_than", 0)) {
            const fill = fill_shop_buy(world, station.id, unit.id, resource_id as market_resource_id_type);
            if (fill.moved) {
                count_trade_out(unit, resource_id as string, held_now);
                held_now = held_now - 1;
                saw_moved = true;
                remaining = remaining - 1;
                continue;
            }
            saw_denied = true;
            remaining = 0;
        }
        piece_index = piece_index + 1;
    }
    save_live_firm_world(manager, world);
    if (saw_moved) {
        return live_market_run.moved;
    }
    if (saw_denied) {
        return live_market_run.denied;
    }
    return live_market_run.not_a_market;
}
