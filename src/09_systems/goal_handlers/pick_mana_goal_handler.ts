import type { goal_handler_type } from "./goal_handler";
import { distance, get_entity_center } from "../../03_helpers/math/geometry";
import { idle_proposal } from "../../01_types/rts2/rts2_resolver";
import { all_of, any_of } from "../../03_helpers/sn1/any_of";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { is_missing, is_number, is_string } from "../../03_helpers/sn1/is";
import { not } from "../../03_helpers/sn1/not";
import { sim_config } from "../../../sim_config";

export const pick_mana_goal_handler: goal_handler_type = {
    execute(manager, unit) {
        const idle_goal = idle_proposal();
        const target_id = get_property(unit, "components.goal.target_id");
        const target_id_is_missing = not(is_number(target_id));
        if (target_id_is_missing) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const pick_target_id = Number(target_id);
        const target = manager.get(pick_target_id);
        const target_is_missing = is_missing(target);
        if (target_is_missing) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const target_has_no_location = is_missing(target, "components.location");
        if (target_has_no_location) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const unit_has_no_location = is_missing(unit, "components.location");
        if (unit_has_no_location) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const target_is_crafter = all_of(not(is_missing(target, "components.rts2_crafter")), not(is_missing(target, "components.mana")));
        const target_is_generator = not(is_missing(target, "components.rts2_mana_generator"));
        const target_is_base = all_of(not(is_missing(target, "components.controllable")), not(is_missing(target, "components.mana")));
        const target_is_chip = any_of(
            not(is_missing(target, "components.rts2_resource_chip")),
            not(is_missing(target, "components.mana_chip")),
        );
        const target_is_not_a_pick_spot = all_of(
            not(target_is_crafter),
            not(target_is_generator),
            not(target_is_base),
            not(target_is_chip),
        );
        if (target_is_not_a_pick_spot) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const generator_stored = get_property(target, "components.rts2_mana_generator.stored", 0);
        const generator_is_empty = all_of(target_is_generator, is(generator_stored, "lower_or_equal_than", 0));
        if (generator_is_empty) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const resource_id = get_property(unit, "components.goal.resource_id");
        let stock = 0;
        if (is_string(resource_id)) {
            stock = get_property(target, "components.mana." + resource_id, 0) as number;
        }
        const crafter_has_nothing_to_pick = all_of(target_is_crafter, is(stock, "lower_or_equal_than", 0));
        if (crafter_has_nothing_to_pick) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const base_has_nothing_to_pick = all_of(target_is_base, is(stock, "lower_or_equal_than", 0));
        if (base_has_nothing_to_pick) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        let claimed_by = get_property(target, "components.rts2_resource_chip.claimed_by");
        if (is_missing(claimed_by)) {
            claimed_by = get_property(target, "components.mana_chip.claimed_by");
        }
        const chip_is_claimed_by_other = all_of(target_is_chip, is_number(claimed_by), is(claimed_by, "different_than", unit.id));
        if (chip_is_claimed_by_other) {
            unit.components.goal = idle_goal.goal;
            return;
        }
        const my_center = get_entity_center(unit);
        const target_center = get_entity_center(target);
        const dist = distance(my_center.x, my_center.y, target_center.x, target_center.y);
        const range = sim_config.rts2.map.mana.pick_range;
        const unit_is_in_pick_range = is(dist, "lower_or_equal_than", range);
        if (unit_is_in_pick_range) {
            unit.components.path = undefined;
            unit.components.action = { type: "none" };
            return;
        }
        const waypoint_count = get_property(unit, "components.path.waypoints.length", 0);
        const path_is_empty = is(waypoint_count, "lower_or_equal_than", 0);
        let path_needs_refresh = path_is_empty;
        const last_index = Number(waypoint_count) - 1;
        const last_index_key = String(Math.max(0, last_index));
        const path_end_x = get_property(unit, "components.path.waypoints." + last_index_key + ".x");
        const path_end_y = get_property(unit, "components.path.waypoints." + last_index_key + ".y");
        const path_end_is_ready = all_of(is_number(path_end_x), is_number(path_end_y));
        if (path_end_is_ready) {
            const path_end_distance = distance(path_end_x as number, path_end_y as number, target_center.x, target_center.y);
            path_needs_refresh = is(path_end_distance, "larger_than", 25);
        }
        if (path_needs_refresh) {
            unit.components.path = {
                waypoints: [{ x: target_center.x, y: target_center.y }],
                current_index: 0,
            };
        }
    },
};
