import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { score_from_range } from "../../03_helpers/ai/score_from_range";

test("score_from_range_maps_start_to_start_score", () => {
    const score = score_from_range(0, 0, 2000, 100, 1);
    const score_is_close = is(score, "equal_to", 100);
    equal(score_is_close, true);
});

test("score_from_range_maps_end_to_end_score", () => {
    const score = score_from_range(2000, 0, 2000, 100, 1);
    const score_is_far = is(score, "equal_to", 1);
    equal(score_is_far, true);
});

test("score_from_range_clamps_below_start", () => {
    const score = score_from_range(-50, 0, 2000, 100, 1);
    const score_is_close = is(score, "equal_to", 100);
    equal(score_is_close, true);
});

test("score_from_range_clamps_above_end", () => {
    const score = score_from_range(4000, 0, 2000, 100, 1);
    const score_is_far = is(score, "equal_to", 1);
    equal(score_is_far, true);
});
