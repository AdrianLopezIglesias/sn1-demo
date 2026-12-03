import { score_from_range } from "./score_from_range";

export const desire_basic_score = 70;
export const inner_panic_score = 90;
export const priority_bonus_divisor = 10;
export const quantity_bonus_offset = 10;
export const close_distance = 100;
export const far_distance = 2500;
export const close_distance_bonus = 1.5;
// A far source is worth a quarter (was a half): the distance penalty is twice as harsh.
export const far_distance_bonus = 0.25;

export function product_goal_score(
    basic_score: number,
    dist: number,
    priority: number,
    required_quantity: number,
    held_quantity: number,
    distance_weight: number = 1,
): number {
    // The weight is a power: above 1 a close source counts for more and a far one for less.
    const base_distance_bonus = score_from_range(dist, close_distance, far_distance, close_distance_bonus, far_distance_bonus);
    const distance_bonus = Math.pow(base_distance_bonus, distance_weight);
    const priority_bonus = priority / priority_bonus_divisor;
    const quantity_bonus = (required_quantity + quantity_bonus_offset) / (held_quantity + quantity_bonus_offset);
    return basic_score * distance_bonus * priority_bonus * quantity_bonus;
}
