import { is } from "../sn1/is";

export function score_from_range(
    value: number,
    range_start: number,
    range_end: number,
    score_at_start: number,
    score_at_end: number,
): number {
    const range_span = range_end - range_start;
    const range_has_no_span = is(range_span, "equal_to", 0);
    if (range_has_no_span) {
        return score_at_start;
    }
    let clamped_value = value;
    const value_is_below_range = is(value, "lower_than", range_start);
    if (value_is_below_range) {
        clamped_value = range_start;
    }
    const value_is_above_range = is(value, "larger_than", range_end);
    if (value_is_above_range) {
        clamped_value = range_end;
    }
    const range_progress = (clamped_value - range_start) / range_span;
    const score_span = score_at_end - score_at_start;
    const mapped_score = score_at_start + range_progress * score_span;
    return mapped_score;
}
