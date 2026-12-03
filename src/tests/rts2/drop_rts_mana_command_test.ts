import { afterEach, beforeEach, test } from "node:test";
import { equal } from "node:assert/strict";
import { sim_config } from "../../../sim_config";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_socket } from "../../04_builders/with_rts2_socket";
import { drop_rts_mana_command } from "../../05_commands/drop_rts_mana_command";
import { stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { apply_job } from "../../03_helpers/rts2/rts2_duty";
import { drop_at_base_proposal } from "../../03_helpers/rts2/rts2_resource_harvest";
import { goal_score } from "../../01_types/goal_score";
import { spawn_transformer } from "../../08_spwaners/spawn_rts2_crafter";
import { empty_manager, test_rng } from "./support/rts2_test_world";

beforeEach(() => {
    sim_config.rts2.market_system_enabled = false;
});

afterEach(() => {
    sim_config.rts2.market_system_enabled = false;
});

test("drop_proposal_carries_the_cargo_amount", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_location(0, 0, 0), with_mana(40));
    const proposal = drop_at_base_proposal(unit, 9, [{ resource_id: "sun", amount: 8 }], goal_score(40));
    const goal_type = get_property(proposal.goal, "type");
    const first_id = get_property(proposal.goal, "cargo.0.resource_id");
    const first_amount = get_property(proposal.goal, "cargo.0.amount");
    const goal_is_drop = is(goal_type, "equal_to", "dropMana");
    const cargo_is_sun = is(first_id, "equal_to", "sun");
    const amount_is_eight = is(first_amount, "equal_to", 8);
    equal(goal_is_drop, true);
    equal(cargo_is_sun, true);
    equal(amount_is_eight, true);
});

test("drop_command_only_drops_listed_cargo", () => {
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80));
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
            desires: [],
        }),
    );
    apply_job(unit, {
        kind: "basic_inventory_management",
        base_id: home.id,
        desires: [],
    });
    const bag = unit.components.mana;
    if (bag) {
        bag.sun = 20;
        bag.water = 4;
    }
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: home.id,
        cargo: [{ resource_id: "sun", amount: 8 }],
    });
    const held_sun = get_property(unit, "components.mana.sun", 0);
    const held_water = get_property(unit, "components.mana.water", 0);
    const base_sun = get_property(home, "components.mana.sun", 0);
    const base_water = get_property(home, "components.mana.water", 0);
    const sun_left_is_twelve = is(held_sun, "equal_to", 12);
    const water_stays_on_unit = is(held_water, "equal_to", 4);
    const sun_went_to_base = is(base_sun, "equal_to", 8);
    const water_stayed_off_base = is(base_water, "equal_to", 0);
    equal(sun_left_is_twelve, true);
    equal(water_stays_on_unit, true);
    equal(sun_went_to_base, true);
    equal(water_stayed_off_base, true);
});

test("drop_command_does_nothing_when_cargo_is_empty", () => {
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80));
    const unit = pipe(
        manager.spawn(),
        with_location(0, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
            desires: [],
        }),
    );
    apply_job(unit, {
        kind: "basic_inventory_management",
        base_id: home.id,
        desires: [],
    });
    const bag = unit.components.mana;
    if (bag) {
        bag.sun = 20;
        bag.water = 4;
    }
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: home.id,
        cargo: [],
    });
    const held_sun = get_property(unit, "components.mana.sun", 0);
    const held_water = get_property(unit, "components.mana.water", 0);
    const sun_untouched = is(held_sun, "equal_to", 20);
    const water_untouched = is(held_water, "equal_to", 4);
    equal(sun_untouched, true);
    equal(water_untouched, true);
});

test("drop_command_honors_resolver_amount_on_the_transformer", () => {
    const manager = empty_manager();
    const transformer = spawn_transformer(manager, 0, 0);
    const unit = pipe(manager.spawn(), with_location(0, 0, 0), with_mana(40));
    const bag = unit.components.mana;
    if (bag) {
        bag.water = 5;
    }
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: transformer.id,
        cargo: [{ resource_id: "water", amount: 4 }],
    });
    const held_water = get_property(unit, "components.mana.water", 0);
    const transformer_water = get_property(transformer, "components.mana.water", 0);
    const unit_kept_two = is(held_water, "equal_to", 2);
    const transformer_took_three = is(transformer_water, "equal_to", 3);
    equal(unit_kept_two, true);
    equal(transformer_took_three, true);
});

test("drop_command_honors_cargo_on_a_second_owned_base", () => {
    const manager = empty_manager();
    const home = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(80), with_rts2_socket("base"));
    const second = pipe(manager.spawn(), with_location(400, 0, 0), with_controllable("P1", 1), with_mana(80), with_rts2_socket("base"));
    const unit = pipe(
        manager.spawn(),
        with_location(400, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: home.id,
            desires: [],
        }),
    );
    const bag = unit.components.mana;
    if (bag) {
        bag.sun = 20;
    }
    drop_rts_mana_command.execute(manager, test_rng(), 0, {
        unit_id: unit.id,
        base_id: second.id,
        cargo: [{ resource_id: "sun", amount: 8 }],
    });
    const held_sun = get_property(unit, "components.mana.sun", 0);
    const second_sun = get_property(second, "components.mana.sun", 0);
    const home_sun = get_property(home, "components.mana.sun", 0);
    const sun_left_is_twelve = is(held_sun, "equal_to", 12);
    const second_took_eight = is(second_sun, "equal_to", 8);
    const home_took_none = is(home_sun, "equal_to", 0);
    equal(sun_left_is_twelve, true);
    equal(second_took_eight, true);
    equal(home_took_none, true);
});
