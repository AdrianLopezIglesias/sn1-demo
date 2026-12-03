import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { goal_score } from "../../01_types/goal_score";

test("goal_score_keeps_the_number", () => {
    const score = goal_score(47);
    const score_is_forty_seven = is(score, "equal_to", 47);
    equal(score_is_forty_seven, true);
});

test("goal_score_can_go_above_one_hundred", () => {
    const score = goal_score(120);
    const score_is_one_hundred_twenty = is(score, "equal_to", 120);
    equal(score_is_one_hundred_twenty, true);
});
