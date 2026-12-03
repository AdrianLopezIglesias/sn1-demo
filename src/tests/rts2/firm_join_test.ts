import { afterEach, test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { sim_config } from "../../../sim_config";
import { goal_score } from "../../01_types/goal_score";
import { all_of } from "../../03_helpers/sn1/any_of";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { is_missing } from "../../03_helpers/sn1/is";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import {
    firm_market_is_running,
    rts2_economy_mode,
    rts2_economy_mode_of,
    transformer_uses_basic_market,
} from "../../03_helpers/rts2/rts2_economy";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_firm_shop } from "../../04_builders/with_firm_shop";
import { with_firm_wallet } from "../../04_builders/with_firm_wallet";
import { with_goal } from "../../04_builders/with_goal";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_brain } from "../../04_builders/with_brain";
import { with_rts2_inner } from "../../04_builders/with_rts2_inner";
import { with_team } from "../../04_builders/with_team";
import { inner_resolvers_for } from "../../07_data/identities/identity_catalog";
import { goal_system_definition } from "../../09_systems/goal_system";
import { drop_rts_mana_command } from "../../05_commands/drop_rts_mana_command";
import { pick_rts_mana_command } from "../../05_commands/pick_rts_mana_command";
import { spawn_transformer } from "../../08_spwaners/spawn_rts2_crafter";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import { evaluate_firm_merchant } from "../../07_data/resolvers/jobs/evaluate_firm_merchant";
import { rts2_firm_shop_system } from "../../09_systems/rts2_firm_shop_system";
import { firm_good, firm_starting_shop_credits, firm_starting_worker_credits } from "../../11_market/firm_types";
import { empty_manager, spawn_sun_source, test_rng } from "./support/rts2_test_world";

afterEach(() => {
    sim_config.rts2.market_system_enabled = true;
    sim_config.rts2.firm_system_enabled = false;
});

function enable_firm() {
    sim_config.rts2.firm_system_enabled = true;
}

function disable_firm() {
    sim_config.rts2.firm_system_enabled = false;
}

function disable_market() {
    sim_config.rts2.market_system_enabled = false;
}

test("economy_mode_is_director_when_both_flags_are_off", () => {
    disable_market();
    disable_firm();
    const mode = rts2_economy_mode_of();
    const mode_is_director = is(mode, "equal_to", rts2_economy_mode.director);
    const transformer_is_closed = is(transformer_uses_basic_market(), "equal_to", false);
    equal(mode_is_director, true);
    equal(transformer_is_closed, true);
});

test("economy_mode_is_basic_market_when_only_market_flag_is_on", () => {
    sim_config.rts2.market_system_enabled = true;
    disable_firm();
    const mode = rts2_economy_mode_of();
    const mode_is_basic = is(mode, "equal_to", rts2_economy_mode.basic_market);
    const transformer_is_open = is(transformer_uses_basic_market(), "equal_to", true);
    equal(mode_is_basic, true);
    equal(transformer_is_open, true);
});

test("economy_mode_is_firm_market_when_firm_flag_is_on", () => {
    enable_firm();
    const mode = rts2_economy_mode_of();
    const mode_is_firm = is(mode, "equal_to", rts2_economy_mode.firm_market);
    const firm_is_running = is(firm_market_is_running(), "equal_to", true);
    const transformer_is_open = is(transformer_uses_basic_market(), "equal_to", true);
    equal(mode_is_firm, true);
    equal(firm_is_running, true);
    equal(transformer_is_open, true);
});

test("firm_merchant_idles_when_firm_is_off", () => {
    disable_firm();
    const manager = empty_manager();
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: 11,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("firm_merchant_picks_the_cup_when_the_shop_has_one_and_the_worker_can_pay", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const home_bag = home.components.mana;
    if (is_missing(home_bag)) {
        equal(false, true);
        return;
    }
    home_bag.coffee_beverage = 1;
    const book = home.components.firm_shop;
    if (is_missing(book)) {
        equal(false, true);
        return;
    }
    book.last_produce_cost.push({
        resource_id: firm_good.coffee_beverage,
        price: 3,
    });
    book.output_asks.push({
        resource_id: firm_good.coffee_beverage,
        price: 3,
    });
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(3),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 10;
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const target_id = get_property(proposal.goal, "target_id");
    const cargo_id = get_property(proposal.goal, "cargo.0.resource_id");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_from_shop = is(target_id, "equal_to", home.id);
    const picks_the_cup = is(cargo_id, "equal_to", firm_good.coffee_beverage);
    equal(goal_is_pick, true);
    equal(picks_from_shop, true);
    equal(picks_the_cup, true);
});

test("firm_merchant_drops_extra_coffee_on_an_open_shop_bid", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const book = home.components.firm_shop;
    if (is_missing(book)) {
        equal(false, true);
        return;
    }
    book.buy_offers.push({
        resource_id: firm_good.coffee,
        price: 1,
        quantity: 1,
        ticks_unfilled: 0,
    });
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 6;
    unit_bag.coffee = 1;
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const target_id = get_property(proposal.goal, "target_id");
    const cargo_id = get_property(proposal.goal, "cargo.0.resource_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_at_shop = is(target_id, "equal_to", home.id);
    const drops_coffee = is(cargo_id, "equal_to", firm_good.coffee);
    equal(goal_is_drop, true);
    equal(drops_at_shop, true);
    equal(drops_coffee, true);
});

test("firm_merchant_idles_when_sun_is_below_the_need_floor", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const book = home.components.firm_shop;
    if (is_missing(book)) {
        equal(false, true);
        return;
    }
    book.buy_offers.push({
        resource_id: firm_good.coffee,
        price: 1,
        quantity: 1,
        ticks_unfilled: 0,
    });
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 3;
    unit_bag.coffee = 1;
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("firm_self_harvest_picks_sun_while_the_sun_curve_is_open", () => {
    enable_firm();
    const manager = empty_manager();
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: 11,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    // Well under her day of sun, so the curve is open.
    unit_bag.sun = 2;
    spawn_sun_source(manager, 10, 0, 8);
    const proposal = evaluate_self_harvest(manager, unit, test_rng(), 0);
    const goal_is_pick = is(proposal.goal.type, "equal_to", "pickMana");
    equal(goal_is_pick, true);
});

test("goal_system_chooses_drop_coffee_on_the_shop_when_firm_is_on", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_goal(),
        with_brain("rts2"),
        with_rts2_inner(inner_resolvers_for("civilian")),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 6;
    unit_bag.coffee = 1;
    rts2_firm_shop_system.update(manager, test_rng(), 0);
    new goal_system_definition().update(manager, test_rng(), 6);
    const goal_type = get_property(unit, "components.goal.type");
    const cargo_id = get_property(unit, "components.goal.cargo.0.resource_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_coffee = is(cargo_id, "equal_to", firm_good.coffee);
    equal(goal_is_drop, true);
    equal(drops_coffee, true);
});

test("firm_shop_system_posts_coffee_bid_and_not_sun", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 6;
    rts2_firm_shop_system.update(manager, test_rng(), 0);
    const book = home.components.firm_shop;
    if (is_missing(book)) {
        equal(false, true);
        return;
    }
    let sun_bid_is_open = false;
    let coffee_bid_is_open = false;
    let offer_index = 0;
    while (is(offer_index, "lower_than", book.buy_offers.length)) {
        const offer = book.buy_offers[offer_index];
        const is_sun = is(offer.resource_id, "equal_to", firm_good.sun);
        const is_coffee = is(offer.resource_id, "equal_to", firm_good.coffee);
        const price_is_open = is(offer.price, "larger_than", 0);
        const quantity_is_open = is(offer.quantity, "larger_than", 0);
        if (all_of(is_sun, price_is_open, quantity_is_open)) {
            sun_bid_is_open = true;
        }
        if (all_of(is_coffee, price_is_open, quantity_is_open)) {
            coffee_bid_is_open = true;
        }
        offer_index = offer_index + 1;
    }
    equal(sun_bid_is_open, false);
    equal(coffee_bid_is_open, true);
});

test("firm_merchant_drops_extra_sun_above_the_need_floor", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const book = home.components.firm_shop;
    if (is_missing(book)) {
        equal(false, true);
        return;
    }
    book.buy_offers.push({
        resource_id: firm_good.sun,
        price: 1,
        quantity: 1,
        ticks_unfilled: 0,
    });
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 6;
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const target_id = get_property(proposal.goal, "target_id");
    const cargo_id = get_property(proposal.goal, "cargo.0.resource_id");
    const cargo_amount = get_property(proposal.goal, "cargo.0.amount");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_at_shop = is(target_id, "equal_to", home.id);
    const drops_sun = is(cargo_id, "equal_to", firm_good.sun);
    const drops_one = is(cargo_amount, "equal_to", 1);
    equal(goal_is_drop, true);
    equal(drops_at_shop, true);
    equal(drops_sun, true);
    equal(drops_one, true);
});

test("firm_merchant_idles_extra_coffee_when_the_shop_has_no_bid", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.coffee = 1;
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_is_idle = is(proposal.goal.type, "equal_to", "idle");
    equal(goal_is_idle, true);
});

test("firm_merchant_drops_water_at_the_heater_when_the_shop_bids_for_steam", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const book = home.components.firm_shop;
    if (is_missing(book)) {
        equal(false, true);
        return;
    }
    book.buy_offers.push({
        resource_id: firm_good.hot_water,
        price: 1,
        quantity: 1,
        ticks_unfilled: 0,
    });
    const transformer = spawn_transformer(manager, 20, 0);
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 10;
    unit_bag.water = 1;
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const target_id = get_property(proposal.goal, "target_id");
    const cargo_id = get_property(proposal.goal, "cargo.0.resource_id");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const drops_at_heater = is(target_id, "equal_to", transformer.id);
    const drops_water = is(cargo_id, "equal_to", "water");
    equal(goal_is_drop, true);
    equal(drops_at_heater, true);
    equal(drops_water, true);
});

test("firm_merchant_picks_steam_from_a_full_heater_after_selling_water", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_controllable("P1", 1),
        with_mana(80),
        with_firm_wallet(firm_starting_shop_credits),
        with_firm_shop(),
    );
    const book = home.components.firm_shop;
    if (is_missing(book)) {
        equal(false, true);
        return;
    }
    book.buy_offers.push({
        resource_id: firm_good.hot_water,
        price: 1,
        quantity: 1,
        ticks_unfilled: 0,
    });
    const transformer = spawn_transformer(manager, 0, 0);
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_firm_wallet(firm_starting_worker_credits),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
        }),
    );
    stamp_self_desire_rows(unit, "civilian");
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.sun = 10;
    unit_bag.water = 2;
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: transformer.id,
        cargo: [{ resource_id: "water", amount: 1 }],
    });
    const transformer_bag = transformer.components.mana;
    if (is_missing(transformer_bag)) {
        equal(false, true);
        return;
    }
    transformer_bag.water = 0;
    transformer_bag.hot_water = 3;
    const proposal = evaluate_firm_merchant(manager, unit, test_rng(), 0);
    const goal_type = get_property(proposal.goal, "type");
    const target_id = get_property(proposal.goal, "target_id");
    const cargo_id = get_property(proposal.goal, "cargo.0.resource_id");
    const goal_is_pick = is(goal_type, "equal_to", "pickMana");
    const picks_from_heater = is(target_id, "equal_to", transformer.id);
    const picks_steam = is(cargo_id, "equal_to", firm_good.hot_water);
    equal(goal_is_pick, true);
    equal(picks_from_heater, true);
    equal(picks_steam, true);
});

test("firm_pick_from_a_shop_does_not_steal_coffee_grain", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80));
    const home_bag = home.components.mana;
    if (is_missing(home_bag)) {
        equal(false, true);
        return;
    }
    home_bag.coffee = 2;
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: home.id,
            cargo: [{ resource_id: firm_good.coffee, amount: 1 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: home.id,
    });
    const unit_coffee = get_property(unit, "components.mana.coffee", 0);
    const shop_coffee = get_property(home, "components.mana.coffee", 0);
    const unit_took_none = is(unit_coffee, "equal_to", 0);
    const shop_kept_two = is(shop_coffee, "equal_to", 2);
    equal(unit_took_none, true);
    equal(shop_kept_two, true);
});

test("firm_well_pick_stays_free", () => {
    enable_firm();
    const manager = empty_manager();
    const spawner = spawn_sun_source(manager, 0, 0, 2);
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: spawner.id,
            cargo: [{ resource_id: firm_good.sun, amount: 1 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: spawner.id,
    });
    const unit_sun = get_property(unit, "components.mana.sun", 0);
    const stored = get_property(spawner, "components.rts2_mana_generator.stored", 0);
    const unit_has_one = is(unit_sun, "equal_to", 1);
    const spawner_has_one = is(stored, "equal_to", 1);
    equal(unit_has_one, true);
    equal(spawner_has_one, true);
});

test("live_mug_fill_sells_the_chain_brews_and_sells_the_cup_at_cost", () => {
    enable_firm();
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80));
    const unit = pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_mana(40));
    const unit_bag = unit.components.mana;
    if (is_missing(unit_bag)) {
        equal(false, true);
        return;
    }
    unit_bag.coffee = 1;
    unit_bag.mug = 1;
    unit_bag.hot_water = 1;
    rts2_firm_shop_system.update(manager, test_rng(), 0);
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: home.id,
        cargo: [
            { resource_id: firm_good.coffee, amount: 1 },
            { resource_id: firm_good.mug, amount: 1 },
            { resource_id: firm_good.hot_water, amount: 1 },
        ],
    });
    const credits_after_sell = get_property(unit, "components.firm_wallet.credits", 0);
    const shop_coffee = get_property(home, "components.mana.coffee", 0);
    const shop_mug = get_property(home, "components.mana.mug", 0);
    const shop_hot_water = get_property(home, "components.mana.hot_water", 0);
    const worker_earned_three = is(credits_after_sell, "equal_to", 3);
    const shop_has_coffee = is(shop_coffee, "equal_to", 1);
    const shop_has_mug = is(shop_mug, "equal_to", 1);
    const shop_has_hot_water = is(shop_hot_water, "equal_to", 1);
    const shop_has_the_chain = all_of(shop_has_coffee, shop_has_mug, shop_has_hot_water);
    equal(worker_earned_three, true);
    equal(shop_has_the_chain, true);
    rts2_firm_shop_system.update(manager, test_rng(), 0);
    const drink_on_shop = get_property(home, "components.mana.coffee_beverage", 0);
    const shop_brewed_one = is(drink_on_shop, "equal_to", 1);
    equal(shop_brewed_one, true);
    unit.components.goal = {
        type: "pickMana",
        assigner: "ai",
        status: "progress",
        score: goal_score(1),
        target_id: home.id,
        cargo: [{ resource_id: firm_good.coffee_beverage, amount: 1 }],
    };
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: home.id,
    });
    const worker_drink = get_property(unit, "components.mana.coffee_beverage", 0);
    const shop_drink = get_property(home, "components.mana.coffee_beverage", 0);
    const worker_credits = get_property(unit, "components.firm_wallet.credits", 0);
    const shop_credits = get_property(home, "components.firm_wallet.credits", 0);
    const worker_holds_the_cup = is(worker_drink, "equal_to", 1);
    const shop_holds_no_cup = is(shop_drink, "equal_to", 0);
    const worker_spent_the_take = is(worker_credits, "equal_to", 0);
    const shop_is_back_to_start = is(shop_credits, "equal_to", firm_starting_shop_credits);
    equal(worker_holds_the_cup, true);
    equal(shop_holds_no_cup, true);
    equal(worker_spent_the_take, true);
    equal(shop_is_back_to_start, true);
});
