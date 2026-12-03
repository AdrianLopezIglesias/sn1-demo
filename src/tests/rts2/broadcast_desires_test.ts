import { upkeep_live_multiplier } from "../../03_helpers/rts2/rts2_tempo";
import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { stamp_self_desire_rows, unit_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_hp } from "../../04_builders/with_hp";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_team } from "../../04_builders/with_team";
import { broadcast_desires_instruction } from "../../07_data/director/instructions/broadcast_desires";
import type { director_commands_type } from "../../09_systems/director/director_instruction";
import { empty_manager } from "./support/rts2_test_world";

const unused_commands = {} as director_commands_type;

test("broadcast_desires_writes_home_rows_and_keeps_self_rows", () => {
    const manager = empty_manager();
    const base = pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(100));
    const worker = pipe(
        manager.spawn(),
        with_team("P1"),
        with_hp(10),
        with_location(1, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], null),
    );
    stamp_self_desire_rows(worker, "civilian");
    broadcast_desires_instruction.execute(manager, "P1", unused_commands);
    const rows = unit_desire_rows(worker);
    let self_sun_need = 0;
    let director_sun = 0;
    let director_water = 0;
    for (const row of rows) {
        const haul_resource_id = get_property(row, "resource_ids.0");
        const is_self_sun_need = is(row.source, "equal_to", "self") && is(haul_resource_id, "equal_to", "sun") && is(row.quantity, "larger_or_equal_than", Math.ceil(24 / upkeep_live_multiplier()) + 3 * Math.ceil(24 / (12 * upkeep_live_multiplier())));
        if (is_self_sun_need) {
            self_sun_need = 1;
        }
        const is_director_sun = is(row.source, "equal_to", "director") && is(haul_resource_id, "equal_to", "sun") && is(row.beneficiary_id, "equal_to", base.id);
        if (is_director_sun) {
            director_sun = row.quantity;
        }
        const is_director_water = is(row.source, "equal_to", "director") && is(haul_resource_id, "equal_to", "water");
        if (is_director_water) {
            director_water = row.quantity;
        }
    }
    equal(is(self_sun_need, "equal_to", 1), true);
    equal(is(director_sun, "equal_to", 10), true);
    equal(is(director_water, "equal_to", 2), true);
});

test("broadcast_desires_replaces_old_director_rows", () => {
    const manager = empty_manager();
    pipe(manager.spawn(), with_location(0, 0, 0), with_controllable("P1", 1), with_mana(100));
    const worker = pipe(
        manager.spawn(),
        with_team("P1"),
        with_hp(10),
        with_location(1, 0, 0),
        with_mana(40),
        with_rts2_duty("civilian", ["harvester"], null),
    );
    stamp_self_desire_rows(worker, "civilian");
    broadcast_desires_instruction.execute(manager, "P1", unused_commands);
    broadcast_desires_instruction.execute(manager, "P1", unused_commands);
    const rows = unit_desire_rows(worker);
    let director_row_count = 0;
    for (const row of rows) {
        const is_director = is(row.source, "equal_to", "director");
        if (is_director) {
            director_row_count = director_row_count + 1;
        }
    }
    equal(is(director_row_count, "equal_to", 4), true);
    const first_source = get_property(rows, "0.source");
    const first_is_self = is(first_source, "equal_to", "self");
    equal(first_is_self, true);
});
