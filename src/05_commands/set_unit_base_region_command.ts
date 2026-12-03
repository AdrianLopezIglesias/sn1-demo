import type { command_handler_type } from "./command_handler";
import { get_entity_center } from "../03_helpers/math/geometry";
import { apply_job, unit_can_take, unit_job } from "../03_helpers/rts2/rts2_duty";
import { basic_inventory_job } from "../07_data/director/instructions/assign_basic_inventory_management";

export type set_unit_base_region_command_type = command_handler_type;

export const set_unit_base_region_command: set_unit_base_region_command_type = {
    execute(manager, _rng, _tick, payload) {
        if (!payload) return;
        const unit_id = payload.unit_id;
        const base_id = payload.base_id;
        if (typeof unit_id !== "number") return;
        if (typeof base_id !== "number") return;
        const unit = manager.get(unit_id);
        const base = manager.get(base_id);
        const ctrl = base?.components.controllable;
        const team_id = unit?.components.team?.id;
        if (!unit || !ctrl || !team_id) return;
        if (ctrl.conversion) return;
        if (ctrl.owner !== team_id) return;

        const job = unit_job(unit);
        if (job?.kind === "solo") {
            apply_job(unit, { ...job, base_id });
            return;
        }
        if (job?.kind === "basic_inventory_management") {
            apply_job(unit, { ...job, base_id });
            return;
        }
        if (job?.kind === "explore_and_conquest_near_base") {
            apply_job(unit, { ...job, base_id });
            return;
        }
        if (job?.kind === "defend_point") {
            apply_job(unit, {
                kind: "defend_point",
                x: get_entity_center(base).x,
                y: get_entity_center(base).y,
                base_id,
            });
            return;
        }
        if (unit_can_take(unit, "basic_inventory_management")) {
            apply_job(unit, basic_inventory_job(base_id));
            return;
        }
        if (unit_can_take(unit, "explore_and_conquest_near_base")) {
            apply_job(unit, { kind: "explore_and_conquest_near_base", base_id });
        }
    },
};
