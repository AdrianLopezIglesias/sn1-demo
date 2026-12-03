import type { system_type } from "../02_engine/tick_engine";
import { sim_config } from "../../sim_config";
import { get_entity_center } from "../03_helpers/math/geometry";
import { board_game_mana_held } from "../03_helpers/boardgame/mana_cost";
import { enqueue_command, get_command_queue } from "../03_helpers/dispatch/queue_helpers";
import { unit_assigned_base_id, unit_identity } from "../03_helpers/rts2/rts2_duty";
import { unit_socket_kind } from "../07_data/sockets/socket_catalog";
import { all_of, any_of } from "../03_helpers/sn1/any_of";
import { is } from "../03_helpers/sn1/is";
import { get_property } from "../03_helpers/sn1/get_property";
import { is_array, is_missing, is_number } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";

export const rts_mana_drop_system: system_type = {
    update(manager) {
        const commands = get_command_queue(manager);
        if (is_missing(commands)) {
            return;
        }
        const units = manager.query(["mana", "location", "team"]);
        const no_units = is(units.length, "equal_to", 0);
        if (no_units) {
            return;
        }
        const drop_range = sim_config.rts2.map.mana.drop_range + 16;
        for (const unit of units) {
            const bag = unit.components.mana;
            if (is_missing(bag)) {
                continue;
            }
            const bag_is_empty = is(board_game_mana_held(bag), "lower_or_equal_than", 0);
            const unit_is_not_civilian = is(unit_identity(unit), "different_than", "civilian");
            const skip_empty_non_civilian = all_of(bag_is_empty, unit_is_not_civilian);
            if (skip_empty_non_civilian) {
                continue;
            }
            const goal_type = get_property(unit, "components.goal.type");
            if (is(goal_type, "different_than", "dropMana")) {
                continue;
            }
            const target_id = get_property(unit, "components.goal.target_id");
            if (not(is_number(target_id))) {
                continue;
            }
            const target = manager.get(Number(target_id));
            if (is_missing(target)) {
                continue;
            }
            const target_has_no_location = is_missing(target, "components.location");
            if (target_has_no_location) {
                continue;
            }
            const unit_has_no_location = is_missing(unit, "components.location");
            if (unit_has_no_location) {
                continue;
            }
            const from = get_entity_center(unit);
            const to = get_entity_center(target);
            const dist = Math.hypot(to.x - from.x, to.y - from.y);
            const unit_is_out_of_drop_range = is(dist, "larger_than", drop_range);
            if (unit_is_out_of_drop_range) {
                continue;
            }
            const target_is_crafter = not(is_missing(target, "components.rts2_crafter"));
            const target_is_stockpile = not(is_missing(target, "components.controllable"));
            const drop_is_transformer = all_of(target_is_crafter, not(target_is_stockpile));
            const cargo = get_property(unit, "components.goal.cargo");
            if (not(is_array(cargo))) {
                continue;
            }
            const cargo_is_empty = is(cargo.length, "equal_to", 0);
            if (cargo_is_empty) {
                continue;
            }
            if (drop_is_transformer) {
                enqueue_command(commands, {
                    action: "drop_rts_mana",
                    payload: { unit_id: unit.id, base_id: Number(target_id), cargo },
                });
                continue;
            }
            const team_id = get_property(unit, "components.team.id");
            const owner = get_property(target, "components.controllable.owner");
            if (is(owner, "different_than", team_id)) {
                continue;
            }
            const target_is_converting = not(is_missing(target, "components.controllable.conversion"));
            if (target_is_converting) {
                continue;
            }
            const assigned_id = unit_assigned_base_id(unit);
            const drop_is_assigned = is(assigned_id, "equal_to", target_id);
            const target_is_base = is(unit_socket_kind(target), "equal_to", "base");
            const stockpile_may_receive = any_of(drop_is_assigned, target_is_base);
            if (not(stockpile_may_receive)) {
                continue;
            }
            enqueue_command(commands, {
                action: "drop_rts_mana",
                payload: { unit_id: unit.id, base_id: Number(target_id), cargo },
            });
        }
    },
};
