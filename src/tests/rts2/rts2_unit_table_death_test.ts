import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { is_missing } from "../../03_helpers/sn1/is";
import { not } from "../../03_helpers/sn1/not";
import { with_director_desire_strictness } from "../../04_builders/with_director_desire_strictness";
import { with_hp } from "../../04_builders/with_hp";
import { with_location } from "../../04_builders/with_location";
import { with_rts2_lineage } from "../../04_builders/with_rts2_lineage";
import { with_rts2_dock } from "../../04_builders/with_rts2_dock";
import { with_team } from "../../04_builders/with_team";
import { rts2_unit_rows } from "../../03_helpers/rts2/rts2_unit_rows";
import { death_system } from "../../09_systems/death_system";
import { empty_manager, test_rng } from "./support/rts2_test_world";

test("unit_rows_sort_from_most_strict_to_least_strict", () => {
    const manager = empty_manager();
    pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10), with_director_desire_strictness(0.4));
    pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10), with_director_desire_strictness(2));
    pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10), with_director_desire_strictness(1));
    const rows = rts2_unit_rows(manager, "P1");
    const first_digits = get_property(rows, "0.director_desire_strictness_digits");
    const second_digits = get_property(rows, "1.director_desire_strictness_digits");
    const third_digits = get_property(rows, "2.director_desire_strictness_digits");
    equal(is(first_digits, "equal_to", "20"), true);
    equal(is(second_digits, "equal_to", "10"), true);
    equal(is(third_digits, "equal_to", "4"), true);
});

test("unit_rows_sort_from_oldest_to_youngest", () => {
    const manager = empty_manager();
    const lineage = (born_tick: number) => with_rts2_lineage({ born_tick, parent_id: null, generation: 0, ancestor_ids: [] });
    pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10), lineage(50));
    pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10), lineage(0));
    pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10), lineage(20));
    const rows = rts2_unit_rows(manager, "P1");
    equal(is(get_property(rows, "0.born_tick"), "equal_to", 0), true);
    equal(is(get_property(rows, "1.born_tick"), "equal_to", 20), true);
    equal(is(get_property(rows, "2.born_tick"), "equal_to", 50), true);
});

test("unit_row_puts_strictness_digits_next_to_the_name", () => {
    const manager = empty_manager();
    pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10), with_director_desire_strictness(0.4));
    const row = rts2_unit_rows(manager, "P1")[0];
    const digits = get_property(row, "director_desire_strictness_digits");
    const digits_are_padded = is(digits, "equal_to", "4");
    equal(digits_are_padded, true);
});

test("unit_row_shows_dead_when_hp_is_gone", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10));
    unit.components.hp = { current: 0, max: 10 };
    const row = rts2_unit_rows(manager, "P1")[0];
    const goal_is_dead = is(get_property(row, "goal"), "equal_to", "dead");
    const row_is_dead = is(get_property(row, "dead"), "equal_to", true);
    equal(goal_is_dead, true);
    equal(row_is_dead, true);
});

test("death_removes_rts2_units_from_the_game", () => {
    const manager = empty_manager();
    pipe(manager.spawn(), with_rts2_dock());
    const queue = manager.spawn();
    queue.components.command_queue = { commands: [], immediate: [] };
    const unit = pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10));
    unit.components.hp = { current: 0, max: 10 };
    death_system.update(manager, test_rng(), 0);
    const destroy_count = queue.components.command_queue.commands.filter((command) => {
        return is(command.action, "equal_to", "destroy_entity");
    }).length;
    const queued_destroy = is(destroy_count, "equal_to", 1);
    equal(queued_destroy, true);
});

test("death_still_destroys_units_when_there_is_no_dock", () => {
    const manager = empty_manager();
    const queue = manager.spawn();
    queue.components.command_queue = { commands: [], immediate: [] };
    const unit = pipe(manager.spawn(), with_team("P1"), with_location(0, 0, 0), with_hp(10));
    unit.components.hp = { current: 0, max: 10 };
    death_system.update(manager, test_rng(), 0);
    const destroy_count = queue.components.command_queue.commands.filter((command) => {
        return is(command.action, "equal_to", "destroy_entity");
    }).length;
    const queued_destroy = is(destroy_count, "equal_to", 1);
    equal(queued_destroy, true);
});
