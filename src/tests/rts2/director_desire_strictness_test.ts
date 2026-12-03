import { test } from "node:test";
import { equal } from "node:assert/strict";
import { pipe } from "remeda";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { desire_basic_score, inner_panic_score, product_goal_score } from "../../03_helpers/ai/product_goal_score";
import { desire_rows_from_seeds, replace_desire_source, stamp_self_desire_rows } from "../../03_helpers/rts2/rts2_desire";
import { director_desire_strictness, director_desire_strictness_digits } from "../../03_helpers/rts2/rts2_director_desire_strictness";
import { with_controllable } from "../../04_builders/with_controllable";
import { with_director_desire_strictness } from "../../04_builders/with_director_desire_strictness";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_rts2_duty } from "../../04_builders/with_rts2_duty";
import { with_team } from "../../04_builders/with_team";
import {
    highest_director_desire_strictness,
    lowest_director_desire_strictness,
} from "../../01_types/components/director_desire_strictness_component";
import { goal_score } from "../../01_types/goal_score";
import { home_desire_seeds } from "../../07_data/director/home_desire_seeds";
import { evaluate_drop_resources_on_base } from "../../07_data/resolvers/inners/evaluate_drop_resources_on_base";
import { evaluate_self_harvest } from "../../07_data/resolvers/inners/evaluate_self_harvest";
import { evaluate_simple_harvest_sun } from "../../07_data/resolvers/jobs/evaluate_simple_harvest_sun";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { empty_manager, set_held_sun, spawn_bag_unit, spawn_sun_source, test_rng } from "./support/rts2_test_world";

test("director_desire_strictness_digits_are_two_from_the_decimal", () => {
    const low_digits = director_desire_strictness_digits(0.4);
    const mid_digits = director_desire_strictness_digits(1);
    const high_digits = director_desire_strictness_digits(2);
    equal(is(low_digits, "equal_to", "4"), true);
    equal(is(mid_digits, "equal_to", "10"), true);
    equal(is(high_digits, "equal_to", "20"), true);
});

test("director_desire_strictness_defaults_to_one_when_missing", () => {
    const manager = empty_manager();
    const unit = spawn_bag_unit(manager, 0, 0, 20);
    const how_strict_the_worker_takes_director_desires = director_desire_strictness(unit);
    const strictness_is_one = is(how_strict_the_worker_takes_director_desires, "equal_to", 1);
    equal(strictness_is_one, true);
});

test("director_desire_strictness_keeps_the_worker_value", () => {
    const manager = empty_manager();
    const unit = pipe(spawn_bag_unit(manager, 0, 0, 20), with_director_desire_strictness(0.4));
    const how_strict_the_worker_takes_director_desires = director_desire_strictness(unit);
    const strictness_is_low = is(how_strict_the_worker_takes_director_desires, "equal_to", 0.4);
    equal(strictness_is_low, true);
});

test("spawn_unit_rolls_director_desire_strictness_in_range", () => {
    const manager = empty_manager();
    spawn_unit(manager, test_rng(), "P1", 0, 0, ["explorer"], "basic", undefined, undefined, "civilian");
    const unit = manager.query(["director_desire_strictness"])[0];
    const how_strict_the_worker_takes_director_desires = get_property(unit, "components.director_desire_strictness.value");
    const is_at_least_lowest = is(how_strict_the_worker_takes_director_desires, "larger_or_equal_than", lowest_director_desire_strictness);
    const is_at_most_highest = is(how_strict_the_worker_takes_director_desires, "lower_or_equal_than", highest_director_desire_strictness);
    equal(is_at_least_lowest, true);
    equal(is_at_most_highest, true);
});

test("simple_harvest_score_scales_with_director_desire_strictness", () => {
    const manager = empty_manager();
    const unit = pipe(
        manager.spawn(),
        with_team("P1"),
        with_location(0, 0, 0),
        with_mana(40),
        with_director_desire_strictness(0.4),
        with_rts2_duty("civilian", ["harvester"], {
            kind: "basic_inventory_management",
            base_id: 11,
            desires: [
                {
                    beneficiary_id: 11,
                    resource_ids: ["sun"],
                    quantity: 10,
                    priority: 4,
                },
            ],
        }),
    );
    spawn_sun_source(manager, 10, 0, 8);
    const proposal = evaluate_simple_harvest_sun(manager, unit, test_rng(), 0);
    const unscaled_score = product_goal_score(desire_basic_score, 10, 4, 10, 0);
    const expected_score = unscaled_score * 0.4;
    const score_is_scaled = is(proposal.score, "equal_to", goal_score(expected_score));
    equal(score_is_scaled, true);
});
