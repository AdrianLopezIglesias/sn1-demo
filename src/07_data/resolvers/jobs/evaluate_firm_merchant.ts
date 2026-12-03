import type { entity_type } from "../../../01_types/entity";
import type { entity_manager_definition } from "../../../02_engine/entity_manager";
import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { goal_score } from "../../../01_types/goal_score";
import { desire_basic_score, product_goal_score } from "../../../03_helpers/ai/product_goal_score";
import { idle_proposal, type rts2_goal_proposal_type } from "../../../01_types/rts2/rts2_resolver";
import type { rts2_resource_id_type } from "../../../01_types/rts2/rts2_resource_id";
import { distance, get_entity_center } from "../../../03_helpers/math/geometry";
import { all_of } from "../../../03_helpers/sn1/any_of";
import { is } from "../../../03_helpers/sn1/is";
import { get_property } from "../../../03_helpers/sn1/get_property";
import { is_missing, is_number, is_string } from "../../../03_helpers/sn1/is";
import { not } from "../../../03_helpers/sn1/not";
import { unit_job } from "../../../03_helpers/rts2/rts2_duty";
import { held_resource_amount, self_want_quantity, unit_desire_rows } from "../../../03_helpers/rts2/rts2_desire";
import {
    can_pick,
    drop_at_base_proposal,
    nearest_generator,
    pick_resource_proposal,
    type resource_source_type,
} from "../../../03_helpers/rts2/rts2_resource_harvest";
import { crafter_common_amount, crafter_intake_slots, nearest_transformer } from "../../../03_helpers/rts2/rts2_crafter";
import { firm_good, type firm_buy_offer_type } from "../../../11_market/firm_types";
import { find_firm_actor, firm_buy_offer_of, firm_stock_quantity, shop_ask_price } from "../../../11_market/firm";
import { load_live_firm_world } from "../../../11_market/live_firm_bridge";
import { live_buy_is_allowed } from "../../../11_market/live_bridge";
import { firm_market_is_running } from "../../../03_helpers/rts2/rts2_economy";

const sale_goods: readonly rts2_resource_id_type[] = [
    firm_good.coffee,
    firm_good.mug,
    firm_good.sun,
    firm_good.breeze,
    firm_good.fun,
    firm_good.hot_water,
];

const paid_holes: readonly rts2_resource_id_type[] = [firm_good.coffee_beverage, firm_good.sassy];
const water_id: rts2_resource_id_type = "water";
const sun_keep_quantity = 4;

function shop_bid_is_open(offer: firm_buy_offer_type | "none"): boolean {
    if (offer === "none") {
        return false;
    }
    const price_is_open = is(offer.price, "larger_than", 0);
    const quantity_is_open = is(offer.quantity, "larger_than", 0);
    return all_of(price_is_open, quantity_is_open);
}

function assigned_or_nearest_base(manager: entity_manager_definition, entity: entity_type): entity_type | "none" {
    const job = unit_job(entity);
    const job_base_id = get_property(job, "base_id");
    if (is_number(job_base_id)) {
        const assigned = manager.get(Number(job_base_id));
        if (not(is_missing(assigned))) {
            return assigned;
        }
    }
    const team_id = get_property(entity, "components.team.id");
    const unit_has_no_location = is_missing(entity, "components.location");
    if (unit_has_no_location) {
        return "none";
    }
    const my = get_entity_center(entity);
    const bases = manager.query(["controllable", "mana", "location"]);
    let champion: entity_type | "none" = "none";
    let champion_dist = 0;
    let base_index = 0;
    let has_champion = false;
    while (is(base_index, "lower_than", bases.length)) {
        const base = bases[base_index];
        const owner = get_property(base, "components.controllable.owner");
        const owner_matches = is(owner, "equal_to", team_id);
        if (not(owner_matches)) {
            base_index = base_index + 1;
            continue;
        }
        const socket_kind = get_property(base, "components.rts2_socket.kind");
        if (is_string(socket_kind)) {
            const socket_is_base = is(socket_kind, "equal_to", "base");
            if (not(socket_is_base)) {
                base_index = base_index + 1;
                continue;
            }
        }
        const to = get_entity_center(base);
        const dist = distance(my.x, my.y, to.x, to.y);
        const is_closer = is(dist, "lower_than", champion_dist);
        if (not(has_champion)) {
            champion = base;
            champion_dist = dist;
            has_champion = true;
            base_index = base_index + 1;
            continue;
        }
        if (is_closer) {
            champion = base;
            champion_dist = dist;
        }
        base_index = base_index + 1;
    }
    return champion;
}

function hot_water_source(manager: entity_manager_definition, entity: entity_type): resource_source_type | null {
    const transformer = nearest_transformer(manager, entity);
    if (is_missing(transformer)) {
        return null;
    }
    const stored = crafter_common_amount(transformer, firm_good.hot_water);
    const transformer_is_empty = is(stored, "lower_or_equal_than", 0);
    if (transformer_is_empty) {
        return null;
    }
    const can_pay_for_hot_water = live_buy_is_allowed(manager, entity.id, transformer.id, firm_good.hot_water);
    if (not(can_pay_for_hot_water)) {
        return null;
    }
    const from = get_entity_center(entity);
    const to = get_entity_center(transformer);
    const dist = distance(from.x, from.y, to.x, to.y);
    return {
        id: transformer.id,
        resource_id: firm_good.hot_water,
        dist,
    };
}

function source_for_sale_good(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_id: rts2_resource_id_type,
): resource_source_type | null {
    const is_hot_water = is(resource_id, "equal_to", firm_good.hot_water);
    if (is_hot_water) {
        return hot_water_source(manager, entity);
    }
    return nearest_generator(manager, entity, [resource_id]);
}

export const evaluate_firm_merchant: goal_evaluator_type = (manager, entity) => {
    const idle_goal = idle_proposal();
    const firm_is_off = is(firm_market_is_running(), "equal_to", false);
    if (firm_is_off) {
        return idle_goal;
    }
    const job = unit_job(entity);
    const job_kind = get_property(job, "kind");
    const job_is_basic_inventory = is(job_kind, "equal_to", "basic_inventory_management");
    if (not(job_is_basic_inventory)) {
        return idle_goal;
    }
    const unit_has_no_bag = is_missing(entity, "components.mana");
    if (unit_has_no_bag) {
        return idle_goal;
    }
    const unit_has_no_location = is_missing(entity, "components.location");
    if (unit_has_no_location) {
        return idle_goal;
    }
    const rows = unit_desire_rows(entity);
    const sun_held = held_resource_amount(entity, firm_good.sun);
    const sun_panic_is_open = is(sun_held, "lower_than", sun_keep_quantity);
    if (sun_panic_is_open) {
        return idle_goal;
    }
    const world = load_live_firm_world(manager);
    let champion = idle_goal;
    const shop_base = assigned_or_nearest_base(manager, entity);
    let shop_actor: ReturnType<typeof find_firm_actor> = "none";
    if (shop_base !== "none") {
        shop_actor = find_firm_actor(world, shop_base.id);
        const wallet = entity.components.firm_wallet;
        let credits = 0;
        if (not(is_missing(wallet))) {
            credits = wallet.credits;
        }
        let hole_index = 0;
        while (is(hole_index, "lower_than", paid_holes.length)) {
            const hole = paid_holes[hole_index];
            const held = held_resource_amount(entity, hole);
            const want = self_want_quantity(rows, entity.id, hole);
            const still_wants = is(held, "lower_than", want);
            if (still_wants) {
                const ask = shop_ask_price(world, shop_base.id, hole);
                let shop_stock = 0;
                if (shop_actor !== "none") {
                    shop_stock = firm_stock_quantity(shop_actor, hole);
                }
                const ask_is_ready = ask !== "none";
                const credits_cover_ask = is(credits, "larger_or_equal_than", ask);
                const can_pay = all_of(ask_is_ready, credits_cover_ask);
                const shelf_has_one = is(shop_stock, "larger_than", 0);
                const buy_is_open = all_of(can_pay, shelf_has_one);
                if (buy_is_open) {
                    const from = get_entity_center(entity);
                    const to = get_entity_center(shop_base);
                    const dist = distance(from.x, from.y, to.x, to.y);
                    const buy_score = product_goal_score(desire_basic_score, dist, 12, 1, held);
                    const proposal = pick_resource_proposal(
                        entity,
                        { id: shop_base.id, resource_id: hole, dist },
                        1,
                        goal_score(buy_score),
                    );
                    const proposal_wins = is(proposal.score, "larger_than", champion.score);
                    if (proposal_wins) {
                        champion = proposal;
                    }
                }
            }
            hole_index = hole_index + 1;
        }
        let sale_index = 0;
        while (is(sale_index, "lower_than", sale_goods.length)) {
            const resource_id = sale_goods[sale_index];
            const held = held_resource_amount(entity, resource_id);
            let keep = 0;
            const resource_is_sun = is(resource_id, "equal_to", firm_good.sun);
            if (resource_is_sun) {
                keep = sun_keep_quantity;
            }
            let extra = held - keep;
            const extra_is_below_zero = is(extra, "lower_than", 0);
            if (extra_is_below_zero) {
                extra = 0;
            }
            const has_extra = is(extra, "larger_than", 0);
            if (has_extra) {
                let offer: firm_buy_offer_type | "none" = "none";
                if (shop_actor !== "none") {
                    offer = firm_buy_offer_of(shop_actor, resource_id);
                }
                const bid_is_open = shop_bid_is_open(offer);
                let bid = 0;
                if (offer !== "none") {
                    bid = offer.price;
                }
                let shop_credits = 0;
                if (shop_actor !== "none") {
                    shop_credits = shop_actor.credits;
                }
                const shop_can_pay = is(shop_credits, "larger_or_equal_than", bid);
                const drop_is_open = all_of(bid_is_open, shop_can_pay);
                if (drop_is_open) {
                    const from = get_entity_center(entity);
                    const to = get_entity_center(shop_base);
                    const dist = distance(from.x, from.y, to.x, to.y);
                    const drop_score = product_goal_score(desire_basic_score, dist, 12, extra, 0) * bid;
                    const proposal = drop_at_base_proposal(
                        entity,
                        shop_base.id,
                        [{ resource_id, amount: 1 }],
                        goal_score(drop_score),
                    );
                    const proposal_wins = is(proposal.score, "larger_than", champion.score);
                    if (proposal_wins) {
                        champion = proposal;
                    }
                }
            }
            sale_index = sale_index + 1;
        }
        let hot_water_offer: firm_buy_offer_type | "none" = "none";
        if (shop_actor !== "none") {
            hot_water_offer = firm_buy_offer_of(shop_actor, firm_good.hot_water);
        }
        const heater_is_needed = shop_bid_is_open(hot_water_offer);
        if (heater_is_needed) {
            const transformer = nearest_transformer(manager, entity);
            if (not(is_missing(transformer))) {
                const held_water = held_resource_amount(entity, water_id);
                const has_water = is(held_water, "larger_than", 0);
                const intake_slots = crafter_intake_slots(transformer);
                const heater_has_intake = is(intake_slots, "larger_than", 0);
                const can_drop_water = all_of(has_water, heater_has_intake);
                if (can_drop_water) {
                    const from = get_entity_center(entity);
                    const to = get_entity_center(transformer);
                    const dist = distance(from.x, from.y, to.x, to.y);
                    const drop_score = product_goal_score(desire_basic_score, dist, 10, 1, 0);
                    const proposal = drop_at_base_proposal(
                        entity,
                        transformer.id,
                        [{ resource_id: water_id, amount: 1 }],
                        goal_score(drop_score),
                    );
                    const proposal_wins = is(proposal.score, "larger_than", champion.score);
                    if (proposal_wins) {
                        champion = proposal;
                    }
                }
                if (not(has_water)) {
                    const unit_can_pick_water = can_pick(entity);
                    if (unit_can_pick_water) {
                        const water_source = nearest_generator(manager, entity, [water_id]);
                        if (not(is_missing(water_source))) {
                            const pick_score = product_goal_score(desire_basic_score, water_source.dist, 8, 1, held_water);
                            const proposal = pick_resource_proposal(entity, water_source, 1, goal_score(pick_score));
                            const proposal_wins = is(proposal.score, "larger_than", champion.score);
                            if (proposal_wins) {
                                champion = proposal;
                            }
                        }
                    }
                }
            }
        }
    }
    const unit_can_pick = can_pick(entity);
    if (not(unit_can_pick)) {
        return champion;
    }
    let fetch_index = 0;
    while (is(fetch_index, "lower_than", sale_goods.length)) {
        const resource_id = sale_goods[fetch_index];
        const held = held_resource_amount(entity, resource_id);
        let keep = 0;
        const resource_is_sun = is(resource_id, "equal_to", firm_good.sun);
        if (resource_is_sun) {
            keep = sun_keep_quantity;
        }
        const held_above_keep = is(held, "larger_than", keep);
        if (held_above_keep) {
            fetch_index = fetch_index + 1;
            continue;
        }
        let listed_offer: firm_buy_offer_type | "none" = "none";
        if (shop_actor !== "none") {
            listed_offer = firm_buy_offer_of(shop_actor, resource_id);
        }
        const shop_wants_this = shop_bid_is_open(listed_offer);
        let shop_credits = 0;
        if (shop_actor !== "none") {
            shop_credits = shop_actor.credits;
        }
        let listed_bid = 0;
        if (listed_offer !== "none") {
            listed_bid = listed_offer.price;
        }
        const shop_can_pay_for_fetch = is(shop_credits, "larger_or_equal_than", listed_bid);
        const fetch_is_open = all_of(shop_wants_this, shop_can_pay_for_fetch);
        if (not(fetch_is_open)) {
            fetch_index = fetch_index + 1;
            continue;
        }
        const source = source_for_sale_good(manager, entity, resource_id);
        if (is_missing(source)) {
            fetch_index = fetch_index + 1;
            continue;
        }
        const pick_score = product_goal_score(desire_basic_score, source.dist, 8, 1, held);
        const proposal = pick_resource_proposal(entity, source, 1, goal_score(pick_score));
        const proposal_wins = is(proposal.score, "larger_than", champion.score);
        if (proposal_wins) {
            champion = proposal;
        }
        fetch_index = fetch_index + 1;
    }
    return champion;
};
