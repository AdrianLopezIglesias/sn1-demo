import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { is_missing } from "../../03_helpers/sn1/is";
import { apply_job, unit_job } from "../../03_helpers/rts2/rts2_duty";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_hp } from "../../04_builders/with_hp";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_rts2_socket } from "../../04_builders/with_rts2_socket";
import { with_team } from "../../04_builders/with_team";
import { assign_basic_inventory_management_instruction } from "../../07_data/director/instructions/assign_basic_inventory_management";
import type { director_commands_type } from "../../09_systems/director/director_instruction";
import type { entity_type } from "../../01_types/entity";
import { empty_manager } from "./support/rts2_test_world";

const unused_commands = {} as director_commands_type;

function spawn_home_base(manager: ReturnType<typeof empty_manager>, x = 0, y = 0): entity_type {
    return pipe(manager.spawn(), with_location(x, y, 0), with_controllable("P1", 1), with_mana(100), with_rts2_socket("base"));
}

function spawn_civilian(manager: ReturnType<typeof empty_manager>): entity_type {
    return pipe(manager.spawn(), with_team("P1"), with_hp(10), with_rts2_duty("civilian", ["harvester"], null));
}

test("assign_basic_inventory_puts_two_civilians_on_the_job", () => {
    const manager = empty_manager();
    const home = spawn_home_base(manager);
    const first = spawn_civilian(manager);
    const second = spawn_civilian(manager);
    assign_basic_inventory_management_instruction.execute(manager, "P1", unused_commands);
    const first_kind = get_property(unit_job(first), "kind");
    const second_kind = get_property(unit_job(second), "kind");
    const first_base_id = get_property(unit_job(first), "base_id");
    const sun_quantity = get_property(unit_job(first), "desires.0.quantity");
    const sun_priority = get_property(unit_job(first), "desires.0.priority");
    const coffee_id = get_property(unit_job(first), "desires.1.resource_ids.0");
    const coffee_quantity = get_property(unit_job(first), "desires.1.quantity");
    const coffee_priority = get_property(unit_job(first), "desires.1.priority");
    const coffee_extra_quantity = get_property(unit_job(first), "desires.2.quantity");
    const coffee_extra_priority = get_property(unit_job(first), "desires.2.priority");
    const mug_id = get_property(unit_job(first), "desires.3.resource_ids.0");
    const mug_quantity = get_property(unit_job(first), "desires.3.quantity");
    const mug_priority = get_property(unit_job(first), "desires.3.priority");
    const mug_extra_quantity = get_property(unit_job(first), "desires.4.quantity");
    const mug_extra_priority = get_property(unit_job(first), "desires.4.priority");
    const hot_water_id = get_property(unit_job(first), "desires.5.resource_ids.0");
    const hot_water_quantity = get_property(unit_job(first), "desires.5.quantity");
    const hot_water_priority = get_property(unit_job(first), "desires.5.priority");
    const hot_water_beneficiary = get_property(unit_job(first), "desires.5.beneficiary_id");
    const hot_water_extra_quantity = get_property(unit_job(first), "desires.6.quantity");
    const hot_water_extra_priority = get_property(unit_job(first), "desires.6.priority");
    const breeze_id = get_property(unit_job(first), "desires.7.resource_ids.0");
    const breeze_quantity = get_property(unit_job(first), "desires.7.quantity");
    const breeze_priority = get_property(unit_job(first), "desires.7.priority");
    const fun_id = get_property(unit_job(first), "desires.8.resource_ids.0");
    const fun_quantity = get_property(unit_job(first), "desires.8.quantity");
    const fun_priority = get_property(unit_job(first), "desires.8.priority");
    const water_id = get_property(unit_job(first), "desires.9.resource_ids.0");
    const water_alt_id = get_property(unit_job(first), "desires.9.resource_ids.1");
    const water_quantity = get_property(unit_job(first), "desires.9.quantity");
    const water_priority = get_property(unit_job(first), "desires.9.priority");
    const water_beneficiary = get_property(unit_job(first), "desires.9.beneficiary_id");
    const water_extra_quantity = get_property(unit_job(first), "desires.10.quantity");
    const water_extra_priority = get_property(unit_job(first), "desires.10.priority");
    const first_is_inventory = is(first_kind, "equal_to", "basic_inventory_management");
    const second_is_inventory = is(second_kind, "equal_to", "basic_inventory_management");
    const first_uses_home = is(first_base_id, "equal_to", home.id);
    equal(first_is_inventory, true);
    equal(second_is_inventory, true);
    equal(first_uses_home, true);
    equal(is(sun_quantity, "equal_to", 10), true);
    equal(is(sun_priority, "equal_to", 4), true);
    equal(is(coffee_id, "equal_to", "coffee"), true);
    equal(is(coffee_quantity, "equal_to", 2), true);
    equal(is(coffee_priority, "equal_to", 12), true);
    equal(is(coffee_extra_quantity, "equal_to", 5), true);
    equal(is(coffee_extra_priority, "equal_to", 6), true);
    equal(is(mug_id, "equal_to", "mug"), true);
    equal(is(mug_quantity, "equal_to", 2), true);
    equal(is(mug_priority, "equal_to", 12), true);
    equal(is(mug_extra_quantity, "equal_to", 5), true);
    equal(is(mug_extra_priority, "equal_to", 6), true);
    equal(is(hot_water_id, "equal_to", "hot_water"), true);
    equal(is(hot_water_quantity, "equal_to", 2), true);
    equal(is(hot_water_priority, "equal_to", 12), true);
    equal(is(hot_water_beneficiary, "equal_to", "best_base"), true);
    equal(is(hot_water_extra_quantity, "equal_to", 5), true);
    equal(is(hot_water_extra_priority, "equal_to", 6), true);
    equal(is(water_id, "equal_to", "water"), true);
    equal(is(water_alt_id, "equal_to", "hot_water"), true);
    equal(is(water_quantity, "equal_to", 2), true);
    equal(is(water_priority, "equal_to", 12), true);
    equal(is(water_beneficiary, "equal_to", "best_transformer"), true);
    equal(is(water_extra_quantity, "equal_to", 4), true);
    equal(is(water_extra_priority, "equal_to", 6), true);
    equal(is(breeze_id, "equal_to", "breeze"), true);
    equal(is(breeze_quantity, "equal_to", 3), true);
    equal(is(breeze_priority, "equal_to", 3), true);
    equal(is(fun_id, "equal_to", "fun"), true);
    equal(is(fun_quantity, "equal_to", 3), true);
    equal(is(fun_priority, "equal_to", 3), true);
    const sun_beneficiary = get_property(unit_job(first), "desires.0.beneficiary_id");
    equal(is(sun_beneficiary, "equal_to", "best_base"), true);
    const coffee_beverage_id = get_property(home, "components.desire_table.rows.9.resource_ids.0");
    const coffee_beverage_quantity = get_property(home, "components.desire_table.rows.9.quantity");
    const sassy_id = get_property(home, "components.desire_table.rows.10.resource_ids.0");
    const sassy_quantity = get_property(home, "components.desire_table.rows.10.quantity");
    equal(is(coffee_beverage_id, "equal_to", "coffee_beverage"), true);
    equal(is(coffee_beverage_quantity, "equal_to", 4), true);
    equal(is(sassy_id, "equal_to", "sassy"), true);
    equal(is(sassy_quantity, "equal_to", 2), true);
});

test("assign_basic_inventory_keeps_existing_workers_and_fills_to_two", () => {
    const manager = empty_manager();
    const home = spawn_home_base(manager);
    const first = spawn_civilian(manager);
    const second = spawn_civilian(manager);
    apply_job(first, {
        kind: "basic_inventory_management",
        base_id: home.id,
        desires: [],
    });
    assign_basic_inventory_management_instruction.execute(manager, "P1", unused_commands);
    const first_kind = get_property(unit_job(first), "kind");
    const second_kind = get_property(unit_job(second), "kind");
    const sun_quantity = get_property(unit_job(first), "desires.0.quantity");
    const first_stays = is(first_kind, "equal_to", "basic_inventory_management");
    const second_joins = is(second_kind, "equal_to", "basic_inventory_management");
    const desires_refreshed = is(sun_quantity, "equal_to", 10);
    equal(first_stays, true);
    equal(second_joins, true);
    equal(desires_refreshed, true);
});

test("assign_basic_inventory_does_not_take_a_seventeenth_civilian", () => {
    const manager = empty_manager();
    spawn_home_base(manager);
    let spawned_count = 0;
    while (spawned_count < 16) {
        spawn_civilian(manager);
        spawned_count = spawned_count + 1;
    }
    const extra = spawn_civilian(manager);
    assign_basic_inventory_management_instruction.execute(manager, "P1", unused_commands);
    const extra_kind = get_property(unit_job(extra), "kind");
    const extra_has_no_job = is_missing(extra_kind);
    equal(extra_has_no_job, true);
});

test("assign_basic_inventory_does_not_change_soldiers", () => {
    const manager = empty_manager();
    spawn_home_base(manager);
    const soldier = pipe(
        manager.spawn(),
        with_team("P1"),
        with_hp(10),
        with_rts2_duty("soldier", ["soldier"], {
            kind: "explore_and_conquest_near_base",
            base_id: 1,
        }),
    );
    assign_basic_inventory_management_instruction.execute(manager, "P1", unused_commands);
    const kind = get_property(unit_job(soldier), "kind");
    const kind_stays_explore = is(kind, "equal_to", "explore_and_conquest_near_base");
    equal(kind_stays_explore, true);
});

test("assign_basic_inventory_stamps_the_same_preferences_on_every_base", () => {
    const manager = empty_manager();
    const home = spawn_home_base(manager, 0, 0);
    const second = spawn_home_base(manager, 400, 0);
    spawn_civilian(manager);
    assign_basic_inventory_management_instruction.execute(manager, "P1", unused_commands);
    const home_sun_quantity = get_property(home, "components.desire_table.rows.0.quantity");
    const second_sun_quantity = get_property(second, "components.desire_table.rows.0.quantity");
    const home_coffee_beverage = get_property(home, "components.desire_table.rows.9.resource_ids.0");
    const second_coffee_beverage = get_property(second, "components.desire_table.rows.9.resource_ids.0");
    equal(is(home_sun_quantity, "equal_to", 10), true);
    equal(is(second_sun_quantity, "equal_to", 10), true);
    equal(is(home_coffee_beverage, "equal_to", "coffee_beverage"), true);
    equal(is(second_coffee_beverage, "equal_to", "coffee_beverage"), true);
});

test("assign_basic_inventory_leaves_solo_civilians_alone", () => {
    const manager = empty_manager();
    const home = spawn_home_base(manager);
    const solo = spawn_civilian(manager);
    apply_job(solo, { kind: "solo", base_id: home.id });
    assign_basic_inventory_management_instruction.execute(manager, "P1", unused_commands);
    const solo_kind = get_property(unit_job(solo), "kind");
    const solo_desires = get_property(unit_job(solo), "desires");
    equal(is(solo_kind, "equal_to", "solo"), true);
    equal(is_missing(solo_desires), true);
});
