import { test } from "node:test";
import { equal, ok } from "node:assert/strict";
import { pipe } from "remeda";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_share_state } from "../../04_builders/with_share_state";
import { set_week_knobs } from "../../03_helpers/rts2/rts2_desire_knobs";
import { unit_needs_plan } from "../../03_helpers/rts2/rts2_crafter";
import { forget_old_asks, keep_price, own_price, request_price } from "../../03_helpers/rts2/rts2_share";
import { market_price } from "../../03_helpers/rts2/rts2_heard_price";
import { rts2_hours_to_ticks } from "../../03_helpers/rts2/rts2_clock";
import { craft_trade_multiplier } from "../../03_helpers/rts2/rts2_need_floor";
import { needs_for_work } from "../../03_helpers/rts2/rts2_trade_usefulness";
import { unit_needs_input } from "../../03_helpers/rts2/rts2_unit_needs";
import { empty_manager, spawn_bag_unit } from "./support/rts2_test_world";

// A worker who can heat water but drinks neither coffee nor tea.
function heater(manager: ReturnType<typeof empty_manager>) {
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 40),
        with_rts2_duty("civilian", ["harvester"], null),
        with_rts2_skills(["heat_water"]),
        with_share_state(),
    );
    set_week_knobs(worker, "civilian");
    return worker;
}

function hears_hot_water_asked_at(worker: ReturnType<typeof heater>, price: number): void {
    worker.components.share_state!.heard = { hot_water: { 99: { price, tick: 1, user: true } } };
}

test("a_heater_with_no_asks_heard_has_no_business", () => {
    const manager = empty_manager();
    const worker = heater(manager);
    worker.components.mana!.heat = 1;
    worker.components.mana!.water = 1;
    equal(unit_needs_plan(worker).crafts.length, 0);
    equal(request_price(worker, "heat", 0), 0);
});

test("once_she_hears_hot_water_asked_for_she_heats_water_to_give", () => {
    const manager = empty_manager();
    const worker = heater(manager);
    hears_hot_water_asked_at(worker, 9);
    // With heat and water in her bag, she lights the fire.
    worker.components.mana!.heat = 1;
    worker.components.mana!.water = 1;
    equal(unit_needs_plan(worker).crafts[0]?.skill_id, "heat_water");
});

test("a_heater_wants_heat_and_water_for_her_business_and_gives_hot_water_at_the_heard_price", () => {
    const manager = empty_manager();
    const worker = heater(manager);
    hears_hot_water_asked_at(worker, 9);
    // Her ingredients are wanted (picked and asked for) at their share of the hot water's worth.
    const wanted = unit_needs_plan(worker).priorities.map((item) => item.resource_id);
    ok(wanted.includes("heat") && wanted.includes("water"));
    ok(request_price(worker, "heat", 0) > 0);
    // Heat and water together are worth 70% of a hot water, in need terms.
    const share_sum = request_price(worker, "heat", 0) + request_price(worker, "water", 0);
    ok(Math.abs(share_sum - 0.7 * (9 / craft_trade_multiplier("hot_water"))) < 0.05, `${share_sum}`);
    // She never asks for hot water herself, and gives each one away at 70% of what she has heard it is worth.
    equal(request_price(worker, "hot_water", 0), 0);
    equal(Math.abs(keep_price(worker, "hot_water", 1) - 9 * 0.7) < 1e-9, true);
});

test("a_heater_asking_for_heat_for_her_business_counts_as_a_real_ask", () => {
    const manager = empty_manager();
    const worker = heater(manager);
    equal(needs_for_work(worker, "heat"), true);
    equal(needs_for_work(worker, "mug"), false);
});

test("the_heard_price_is_the_average_of_the_three_highest_asks_and_an_ask_expires_after_8_hours", () => {
    const manager = empty_manager();
    const worker = heater(manager);
    worker.components.share_state!.heard = {
        mug: {
            1: { price: 2, tick: 0, user: true },
            2: { price: 9, tick: 0, user: true },
            3: { price: 6, tick: 100, user: true },
            4: { price: 3, tick: 100, user: true },
            5: { price: 12, tick: 100, user: false },
        },
    };
    // The middleman's 12 is left out; the top three are 9, 6 and 3.
    equal(market_price(worker, "mug"), 6);
    // 8 hours after tick 0, the asks from tick 0 are gone: 6 and 3 remain.
    forget_old_asks(worker, rts2_hours_to_ticks(8) + 1);
    equal(market_price(worker, "mug"), 4.5);
});

// A worker who presses juice and drinks it too, holding exactly the juice her own need wants.
function juicer_with_her_own_juice(manager: ReturnType<typeof empty_manager>) {
    const worker = pipe(
        spawn_bag_unit(manager, 0, 0, 40),
        with_rts2_duty("civilian", ["harvester"], null),
        with_rts2_skills(["press_juice"]),
        with_share_state(),
    );
    set_week_knobs(worker, "civilian");
    const own_enough = unit_needs_input(worker, ["press_juice"])!.needs.find((need) => need.resource_id === "juice")!.enough!;
    worker.components.mana!.juice = own_enough;
    return { worker, own_enough };
}

test("a_maker_with_her_own_juice_full_and_no_asks_heard_asks_her_own_price_for_water", () => {
    const { worker } = juicer_with_her_own_juice(empty_manager());
    equal(request_price(worker, "water", 0), own_price(worker, "water", 0));
});

test("a_maker_who_drinks_her_juice_also_sells_it_at_the_heard_price_and_wants_water_to_press_more", () => {
    const { worker, own_enough } = juicer_with_her_own_juice(empty_manager());
    worker.components.share_state!.heard = { juice: { 99: { price: 30, tick: 1, user: true } } };
    // Her own need is full, so her selling price wins: 70% of what she has heard juice is worth.
    ok(Math.abs(keep_price(worker, "juice", own_enough) - 30 * 0.7) < 1e-9, `${keep_price(worker, "juice", own_enough)}`);
    // She keeps a few to sell, so water is worth more to her than her own thirst: she asks more for it and keeps it at more.
    ok(request_price(worker, "water", 0) > own_price(worker, "water", 0), `${request_price(worker, "water", 0)}`);
    ok(keep_price(worker, "water", 1) > own_price(worker, "water", 1), `${keep_price(worker, "water", 1)}`);
});
