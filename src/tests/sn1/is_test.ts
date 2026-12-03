import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";

test("[is library] returns true for equal values and false for different values when evaluating equal_to", () => {
    const equal_matches = is(3, "equal_to", 3);
    equal(equal_matches, true, "equal values match because strictly equal");
    const equal_misses = is(3, "equal_to", 4);
    equal(equal_misses, false, "different values miss because not strictly equal");
});

test("[is library] returns true for different values and false for equal values when evaluating different", () => {
    const different_matches = is(3, "different_than", 4);
    equal(different_matches, true, "different values match because not strictly equal");
    const different_misses = is(3, "different_than", 3);
    equal(different_misses, false, "equal values miss because strictly equal");
});

test("[is library] returns true only below the boundary when evaluating lower_than", () => {
    const lower_matches = is(2, "lower_than", 3);
    equal(lower_matches, true, "two is lower than three");
    const lower_misses_at_boundary = is(3, "lower_than", 3);
    equal(lower_misses_at_boundary, false, "three is not lower than three");
    const lower_misses_above = is(4, "lower_than", 3);
    equal(lower_misses_above, false, "four is not lower than three");
});

test("[is library] returns true at the boundary and above when evaluating not_lower_than", () => {
    const not_lower_misses = is(2, "not_lower_than", 3);
    equal(not_lower_misses, false, "two is lower than three so it is not not lower");
    const not_lower_matches_at_boundary = is(3, "not_lower_than", 3);
    equal(not_lower_matches_at_boundary, true, "three is not lower than three");
    const not_lower_matches_above = is(4, "not_lower_than", 3);
    equal(not_lower_matches_above, true, "four is not lower than three");
});

test("[is library] returns true at the boundary and below when evaluating lower_or_equal_than", () => {
    const lower_or_equal_matches_below = is(2, "lower_or_equal_than", 3);
    equal(lower_or_equal_matches_below, true, "two is lower than or equal to three");
    const lower_or_equal_matches_at_boundary = is(3, "lower_or_equal_than", 3);
    equal(lower_or_equal_matches_at_boundary, true, "three is lower than or equal to three");
    const lower_or_equal_misses_above = is(4, "lower_or_equal_than", 3);
    equal(lower_or_equal_misses_above, false, "four is not lower than or equal to three");
});

test("[is library] returns true only above the boundary when evaluating not_lower_or_equal_than", () => {
    const not_lower_or_equal_misses_below = is(2, "not_lower_or_equal_than", 3);
    equal(not_lower_or_equal_misses_below, false, "two is lower than or equal to three so it is not not lower or equal");
    const not_lower_or_equal_misses_at_boundary = is(3, "not_lower_or_equal_than", 3);
    equal(not_lower_or_equal_misses_at_boundary, false, "three is lower than or equal to three so it is not not lower or equal");
    const not_lower_or_equal_matches_above = is(4, "not_lower_or_equal_than", 3);
    equal(not_lower_or_equal_matches_above, true, "four is not lower than or equal to three");
});

test("[is library] returns true only above the boundary when evaluating larger_than", () => {
    const larger_matches = is(4, "larger_than", 3);
    equal(larger_matches, true, "four is larger than three");
    const larger_misses_at_boundary = is(3, "larger_than", 3);
    equal(larger_misses_at_boundary, false, "three is not larger than three");
    const larger_misses_below = is(2, "larger_than", 3);
    equal(larger_misses_below, false, "two is not larger than three");
});

test("[is library] returns true at the boundary and below when evaluating not_larger_than", () => {
    const not_larger_misses = is(4, "not_larger_than", 3);
    equal(not_larger_misses, false, "four is larger than three so it is not not larger");
    const not_larger_matches_at_boundary = is(3, "not_larger_than", 3);
    equal(not_larger_matches_at_boundary, true, "three is not larger than three");
    const not_larger_matches_below = is(2, "not_larger_than", 3);
    equal(not_larger_matches_below, true, "two is not larger than three");
});

test("[is library] returns true at the boundary and above when evaluating larger_or_equal_than", () => {
    const larger_or_equal_matches_above = is(4, "larger_or_equal_than", 3);
    equal(larger_or_equal_matches_above, true, "four is larger than or equal to three");
    const larger_or_equal_matches_at_boundary = is(3, "larger_or_equal_than", 3);
    equal(larger_or_equal_matches_at_boundary, true, "three is larger than or equal to three");
    const larger_or_equal_misses_below = is(2, "larger_or_equal_than", 3);
    equal(larger_or_equal_misses_below, false, "two is not larger than or equal to three");
});

test("[is library] returns true only below the boundary when evaluating not_larger_or_equal_than", () => {
    const not_larger_or_equal_misses_above = is(4, "not_larger_or_equal_than", 3);
    equal(not_larger_or_equal_misses_above, false, "four is larger than or equal to three so it is not not larger or equal");
    const not_larger_or_equal_misses_at_boundary = is(3, "not_larger_or_equal_than", 3);
    equal(not_larger_or_equal_misses_at_boundary, false, "three is larger than or equal to three so it is not not larger or equal");
    const not_larger_or_equal_matches_below = is(2, "not_larger_or_equal_than", 3);
    equal(not_larger_or_equal_matches_below, true, "two is not larger than or equal to three");
});

test("[is library] returns false for any relation when the left value is missing", () => {
    const missing_differs = is(null, "different_than", 1);
    equal(missing_differs, false, "a missing left never differs because it posits nothing");
    const missing_not_lower = is(undefined, "not_lower_than", 5);
    equal(missing_not_lower, false, "a missing left never denies a relation because it posits nothing");
});

test("[is library] returns false for numeric relations when either side is not a number", () => {
    const left_is_text = is("a", "lower_than", 5);
    equal(left_is_text, false, "a non numeric left posits no numeric relation");
    const right_is_text = is(5, "not_lower_or_equal_than", "a");
    equal(right_is_text, false, "a non numeric right posits no numeric relation");
});