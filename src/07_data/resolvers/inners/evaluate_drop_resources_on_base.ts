import type { drop_cargo_piece_type } from "../../../01_types/components/goal_component";
import { craft_claimed_amount } from "../../../03_helpers/rts2/rts2_crafter";
import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import { goal_score } from "../../../01_types/goal_score";
import type { desire_row_type } from "../../../01_types/rts2/desire_table";
import { idle_proposal } from "../../../01_types/rts2/rts2_resolver";
import { desire_basic_score, product_goal_score } from "../../../03_helpers/ai/product_goal_score";
import { distance, get_entity_center } from "../../../03_helpers/math/geometry";
import { is } from "../../../03_helpers/sn1/is";
import { is_missing, is_number } from "../../../03_helpers/sn1/is";
import { not } from "../../../03_helpers/sn1/not";
import { director_desire_strictness } from "../../../03_helpers/rts2/rts2_director_desire_strictness";
import { drop_at_base_proposal } from "../../../03_helpers/rts2/rts2_resource_harvest";
import {
    desire_haul_resource_id,
    give_quantity,
    held_resource_amount,
    held_resource_ids_amount,
    unit_desire_rows,
} from "../../../03_helpers/rts2/rts2_desire";

export const evaluate_drop_resources_on_base: goal_evaluator_type = (manager, entity) => {
    const idle_goal = idle_proposal();
    const unit_has_no_bag = is_missing(entity, "components.mana");
    if (unit_has_no_bag) {
        return idle_goal;
    }
    const unit_has_no_location = is_missing(entity, "components.location");
    if (unit_has_no_location) {
        return idle_goal;
    }
    const rows = unit_desire_rows(entity);
    const no_rows = is(rows.length, "equal_to", 0);
    if (no_rows) {
        return idle_goal;
    }
    const how_strict_the_worker_takes_director_desires = director_desire_strictness(entity);
    const self_rows: desire_row_type[] = [];
    for (const row of rows) {
        const row_is_self = is(row.beneficiary_id, "equal_to", entity.id);
        if (row_is_self) {
            self_rows.push(row);
        }
    }
    let chosen_beneficiary_id = null;
    let chosen_score = 0;
    for (const row of rows) {
        const row_is_self = is(row.beneficiary_id, "equal_to", entity.id);
        if (row_is_self) {
            continue;
        }
        const target = manager.get(row.beneficiary_id);
        if (is_missing(target)) {
            continue;
        }
        const target_has_no_bag = is_missing(target, "components.mana");
        if (target_has_no_bag) {
            continue;
        }
        const target_has_no_location = is_missing(target, "components.location");
        if (target_has_no_location) {
            continue;
        }
        const haul_resource_id = desire_haul_resource_id(row.resource_ids);
        if (is_missing(haul_resource_id)) {
            continue;
        }
        const self_held = held_resource_amount(entity, haul_resource_id) - craft_claimed_amount(entity, haul_resource_id);
        const target_held = held_resource_ids_amount(target, row.resource_ids);
        const give = give_quantity(self_rows, row, self_held, target_held);
        const nothing_to_give = is(give, "lower_or_equal_than", 0);
        if (nothing_to_give) {
            continue;
        }
        const from = get_entity_center(entity);
        const to = get_entity_center(target);
        const dist = distance(from.x, from.y, to.x, to.y);
        let how_strict_this_row_takes_director_desires = 1;
        const source_is_director = is(row.source, "equal_to", "director");
        if (source_is_director) {
            how_strict_this_row_takes_director_desires = how_strict_the_worker_takes_director_desires;
        }
        const unscaled_row_score = product_goal_score(desire_basic_score, dist, row.priority, row.quantity, target_held);
        const row_score = unscaled_row_score * how_strict_this_row_takes_director_desires;
        const score_is_higher = is(row_score, "larger_than", chosen_score);
        if (not(score_is_higher)) {
            continue;
        }
        chosen_score = row_score;
        chosen_beneficiary_id = row.beneficiary_id;
    }
    if (not(is_number(chosen_beneficiary_id))) {
        return idle_goal;
    }
    const drop_target_id = Number(chosen_beneficiary_id);
    const target = manager.get(drop_target_id);
    if (is_missing(target)) {
        return idle_goal;
    }
    const cargo: drop_cargo_piece_type[] = [];
    for (const row of rows) {
        const row_is_this_target = is(row.beneficiary_id, "equal_to", drop_target_id);
        if (not(row_is_this_target)) {
            continue;
        }
        const haul_resource_id = desire_haul_resource_id(row.resource_ids);
        if (is_missing(haul_resource_id)) {
            continue;
        }
        const drop_resource_id = haul_resource_id;
        const self_held = held_resource_amount(entity, drop_resource_id) - craft_claimed_amount(entity, drop_resource_id);
        const target_held = held_resource_ids_amount(target, row.resource_ids);
        const give = give_quantity(self_rows, row, self_held, target_held);
        const nothing_to_give = is(give, "lower_or_equal_than", 0);
        if (nothing_to_give) {
            continue;
        }
        cargo.push({
            resource_id: drop_resource_id,
            amount: give,
        });
    }
    const cargo_is_empty = is(cargo.length, "equal_to", 0);
    if (cargo_is_empty) {
        return idle_goal;
    }
    return drop_at_base_proposal(entity, drop_target_id, cargo, goal_score(chosen_score));
};
