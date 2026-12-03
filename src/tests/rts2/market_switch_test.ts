import { afterEach, test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { sim_config } from "../../../sim_config";
import { goal_score } from "../../01_types/goal_score";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_goal } from "../../04_builders/with_goal";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_socket } from "../../04_builders/with_rts2_socket";
import { with_team } from "../../04_builders/with_team";
import { drop_rts_mana_command } from "../../05_commands/drop_rts_mana_command";
import { pick_rts_mana_command } from "../../05_commands/pick_rts_mana_command";
import { spawn_transformer } from "../../08_spwaners/spawn_rts2_crafter";
import { query_operation_lines } from "../../11_market/ledger";
import { ensure_market_ledger, live_scoring_agent } from "../../11_market/live_bridge";
import { empty_manager, spawn_sun_source, test_rng } from "./support/rts2_test_world";

function enable_market() {
    sim_config.rts2.market_system_enabled = true;
}

function disable_market() {
    sim_config.rts2.market_system_enabled = false;
}

afterEach(() => {
    disable_market();
});

test("market_sell_one_sun_to_p1_base_writes_one_line", () => {
    enable_market();
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80), with_rts2_socket("base"));
    const unit = pipe(manager.spawn(), with_location(0, 0, 0), with_mana(40), with_team("P1"));
    const bag = unit.components.mana;
    if (bag) {
        bag.sun = 1;
    }
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: home.id,
        cargo: [{ resource_id: "sun", amount: 1 }],
    });
    const lines = query_operation_lines(ensure_market_ledger(manager), {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const unit_sun = get_property(unit, "components.mana.sun", 0);
    const base_sun = get_property(home, "components.mana.sun", 0);
    const unit_is_empty = is(unit_sun, "equal_to", 0);
    const base_has_one = is(base_sun, "equal_to", 1);
    const line_count_is_one = is(lines.length, "equal_to", 1);
    disable_market();
    equal(unit_is_empty, true);
    equal(base_has_one, true);
    equal(line_count_is_one, true);
});

test("market_sell_loop_snaps_a_new_price_each_one", () => {
    enable_market();
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80), with_rts2_socket("base"));
    const unit = pipe(manager.spawn(), with_location(0, 0, 0), with_mana(40), with_team("P1"));
    const bag = unit.components.mana;
    if (bag) {
        bag.sun = 3;
    }
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: home.id,
        cargo: [{ resource_id: "sun", amount: 3 }],
    });
    const lines = query_operation_lines(ensure_market_ledger(manager), {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const line_count_is_three = is(lines.length, "equal_to", 3);
    const first_differs_second = is(lines[0].snapped_price, "equal_to", lines[1].snapped_price);
    const second_differs_third = is(lines[1].snapped_price, "equal_to", lines[2].snapped_price);
    const second_is_lower = is(lines[1].snapped_price, "lower_than", lines[0].snapped_price);
    disable_market();
    equal(line_count_is_three, true);
    equal(first_differs_second, false);
    equal(second_differs_third, false);
    equal(second_is_lower, true);
});

test("market_buy_from_p1_base_stops_when_credit_is_too_low", () => {
    enable_market();
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80), with_rts2_socket("base"));
    const home_bag = home.components.mana;
    if (home_bag) {
        home_bag.sun = 2;
    }
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_team("P1"),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: home.id,
            cargo: [{ resource_id: "sun", amount: 2 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: home.id,
    });
    const unit_sun = get_property(unit, "components.mana.sun", 0);
    const base_sun = get_property(home, "components.mana.sun", 0);
    const unit_took_none = is(unit_sun, "equal_to", 0);
    const base_kept_two = is(base_sun, "equal_to", 2);
    disable_market();
    equal(unit_took_none, true);
    equal(base_kept_two, true);
});

test("market_buy_from_sun_spawner_is_free_and_silent", () => {
    enable_market();
    const manager = empty_manager();
    const spawner = spawn_sun_source(manager, 0, 0, 2);
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_team("P1"),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: spawner.id,
            cargo: [{ resource_id: "sun", amount: 1 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: spawner.id,
    });
    const lines = query_operation_lines(ensure_market_ledger(manager), {
        operator_id: "any",
        station_id: "any",
        side: "any",
        resource_id: "any",
    });
    const unit_sun = get_property(unit, "components.mana.sun", 0);
    const stored = get_property(spawner, "components.rts2_mana_generator.stored", 0);
    const unit_has_one = is(unit_sun, "equal_to", 1);
    const spawner_has_one = is(stored, "equal_to", 1);
    const ledger_is_empty = is(lines.length, "equal_to", 0);
    disable_market();
    equal(unit_has_one, true);
    equal(spawner_has_one, true);
    equal(ledger_is_empty, true);
});

test("market_sell_water_then_buy_hot_water_at_a_transformer", () => {
    enable_market();
    const manager = empty_manager();
    const transformer = spawn_transformer(manager, 0, 0);
    const transformer_bag = transformer.components.mana;
    if (transformer_bag) {
        transformer_bag.hot_water = 1;
    }
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_team("P1"),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: transformer.id,
            cargo: [{ resource_id: "hot_water", amount: 1 }],
        }),
    );
    const bag = unit.components.mana;
    if (bag) {
        bag.water = 1;
    }
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: transformer.id,
        cargo: [{ resource_id: "water", amount: 1 }],
    });
    const credit_after_sell = live_scoring_agent(manager, unit.id, transformer.id);
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: transformer.id,
    });
    const credit_after_buy = live_scoring_agent(manager, unit.id, transformer.id);
    const unit_hot_water = get_property(unit, "components.mana.hot_water", 0);
    const credit_was_one = is(credit_after_sell.credit, "equal_to", 1);
    const credit_is_zero = is(credit_after_buy.credit, "equal_to", 0);
    const unit_has_hot_water = is(unit_hot_water, "equal_to", 1);
    disable_market();
    equal(credit_was_one, true);
    equal(credit_is_zero, true);
    equal(unit_has_hot_water, true);
});

test("market_other_team_buy_at_a_base_does_not_move", () => {
    enable_market();
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80), with_rts2_socket("base"));
    const home_bag = home.components.mana;
    if (home_bag) {
        home_bag.sun = 2;
    }
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_team("P2"),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: home.id,
            cargo: [{ resource_id: "sun", amount: 1 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: home.id,
    });
    const unit_sun = get_property(unit, "components.mana.sun", 0);
    const base_sun = get_property(home, "components.mana.sun", 0);
    const unit_took_none = is(unit_sun, "equal_to", 0);
    const base_kept_two = is(base_sun, "equal_to", 2);
    disable_market();
    equal(unit_took_none, true);
    equal(base_kept_two, true);
});

test("market_worker_to_worker_is_closed", () => {
    enable_market();
    const manager = empty_manager();
    const holder = pipe(manager.spawn(), with_location(0, 0, 0), with_mana(40), with_team("P1"));
    const holder_bag = holder.components.mana;
    if (holder_bag) {
        holder_bag.sun = 2;
    }
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_team("P1"),
        with_goal({
            type: "pickMana",
            assigner: "ai",
            status: "progress",
            score: goal_score(1),
            target_id: holder.id,
            cargo: [{ resource_id: "sun", amount: 1 }],
        }),
    );
    pick_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        mana_id: holder.id,
    });
    const unit_sun = get_property(unit, "components.mana.sun", 0);
    const holder_sun = get_property(holder, "components.mana.sun", 0);
    const unit_took_none = is(unit_sun, "equal_to", 0);
    const holder_kept_two = is(holder_sun, "equal_to", 2);
    disable_market();
    equal(unit_took_none, true);
    equal(holder_kept_two, true);
});
