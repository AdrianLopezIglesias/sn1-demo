import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { with_hp } from "../../04_builders/with_hp";
import { damage_entity_command } from "../../05_commands/damage_entity_command";
import { empty_manager, test_rng } from "./support/rts2_test_world";

test("damage_clamps_hp_at_zero", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_hp(10));
    damage_entity_command.execute(manager, test_rng(), 0, { id: unit.id, amount: 25 });
    const hp_current = get_property(unit, "components.hp.current");
    const hp_is_zero = is(hp_current, "equal_to", 0);
    equal(hp_is_zero, true);
});

test("damage_does_not_go_below_zero_on_a_second_hit", () => {
    const manager = empty_manager();
    const unit = pipe(manager.spawn(), with_hp(10));
    unit.components.hp = { current: 0, max: 10 };
    damage_entity_command.execute(manager, test_rng(), 0, { id: unit.id, amount: 8 });
    const hp_current = get_property(unit, "components.hp.current");
    const hp_is_zero = is(hp_current, "equal_to", 0);
    equal(hp_is_zero, true);
});
