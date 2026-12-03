import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import {
    close_distance,
    close_distance_bonus,
    desire_basic_score,
    far_distance,
    far_distance_bonus,
    product_goal_score,
} from "../../03_helpers/ai/product_goal_score";

test("product_goal_score_uses_close_bonus_when_empty", () => {
    const score = product_goal_score(desire_basic_score, close_distance, 10, 10, 0);
    const expected = desire_basic_score * close_distance_bonus * 1 * 2;
    const score_matches = is(score, "equal_to", expected);
    equal(score_matches, true);
});

test("product_goal_score_uses_far_bonus_when_empty", () => {
    const score = product_goal_score(desire_basic_score, far_distance, 10, 10, 0);
    const expected = desire_basic_score * far_distance_bonus * 1 * 2;
    const score_matches = is(score, "equal_to", expected);
    equal(score_matches, true);
});

test("product_goal_score_softens_when_almost_full", () => {
    const empty_score = product_goal_score(desire_basic_score, close_distance, 10, 10, 0);
    const almost_full_score = product_goal_score(desire_basic_score, close_distance, 10, 10, 8);
    const empty_is_higher = is(empty_score, "larger_than", almost_full_score);
    equal(empty_is_higher, true);
});

test("product_goal_score_distance_weight_raises_the_distance_bonus_to_a_power", () => {
    const close_score = product_goal_score(desire_basic_score, close_distance, 10, 10, 0, 2);
    const far_score = product_goal_score(desire_basic_score, far_distance, 10, 10, 0, 2);
    equal(close_score, desire_basic_score * close_distance_bonus * close_distance_bonus * 1 * 2);
    equal(far_score, desire_basic_score * far_distance_bonus * far_distance_bonus * 1 * 2);
});
