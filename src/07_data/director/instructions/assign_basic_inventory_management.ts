import type { entity_type } from "../../../01_types/entity";
import type { desire_row_type, job_desire_type } from "../../../01_types/rts2/desire_table";
import type { job_type } from "../../../01_types/rts2/rts2_duty";
import { apply_job, unit_can_take, unit_identity, unit_job } from "../../../03_helpers/rts2/rts2_duty";
import { desire_rows_from_seeds, replace_desire_source } from "../../../03_helpers/rts2/rts2_desire";
import { is } from "../../../03_helpers/sn1/is";
import { get_property } from "../../../03_helpers/sn1/get_property";
import { is_boolean, is_missing } from "../../../03_helpers/sn1/is";
import { not } from "../../../03_helpers/sn1/not";
import { owned_base_sockets, team_units } from "../../../09_systems/director/director_helpers";
import type { director_instruction_type } from "../../../09_systems/director/director_instruction";
import {
    basic_inventory_base_desire_seeds,
    basic_inventory_base_output_desire_seeds,
    basic_inventory_transformer_desire_seeds,
} from "../basic_inventory_desire_seeds";

const worker_count_wanted = 16;

function copy_job_desires(): job_desire_type[] {
    const desires: job_desire_type[] = [];
    for (const seed of basic_inventory_base_desire_seeds) {
        desires.push({
            beneficiary_id: "best_base",
            resource_ids: [...seed.resource_ids],
            quantity: seed.quantity,
            priority: seed.priority,
        });
    }
    for (const seed of basic_inventory_transformer_desire_seeds) {
        desires.push({
            beneficiary_id: "best_transformer",
            resource_ids: [...seed.resource_ids],
            quantity: seed.quantity,
            priority: seed.priority,
        });
    }
    return desires;
}

export function basic_inventory_job(home_id: number): job_type {
    return {
        kind: "basic_inventory_management",
        base_id: home_id,
        desires: copy_job_desires(),
    };
}

function stamp_kitchen_preferences(kitchen: entity_type): void {
    const inventory_rows = desire_rows_from_seeds(kitchen.id, "director", basic_inventory_base_desire_seeds);
    const output_rows = desire_rows_from_seeds(kitchen.id, "director", basic_inventory_base_output_desire_seeds);
    const preference_rows: desire_row_type[] = [];
    for (const row of inventory_rows) {
        preference_rows.push(row);
    }
    for (const row of output_rows) {
        preference_rows.push(row);
    }
    replace_desire_source(kitchen, "director", preference_rows);
}

export const assign_basic_inventory_management_instruction: director_instruction_type = {
    id: "assign_basic_inventory_management",
    target: "civilian",
    execute(manager, team_id) {
        const kitchens = owned_base_sockets(manager, team_id);
        kitchens.sort((left, right) => left.id - right.id);
        const home = kitchens[0];
        if (is_missing(home)) {
            return;
        }
        for (const kitchen of kitchens) {
            stamp_kitchen_preferences(kitchen);
        }
        const job = basic_inventory_job(home.id);
        const civilians = team_units(manager, team_id)
            .filter((unit) => is(unit_identity(unit), "equal_to", "civilian"))
            .sort((left, right) => left.id - right.id);
        let assigned_count = 0;
        for (const unit of civilians) {
            const current_kind = get_property(unit_job(unit), "kind");
            const already_on_job = is(current_kind, "equal_to", "basic_inventory_management");
            if (not(already_on_job)) {
                continue;
            }
            apply_job(unit, job);
            assigned_count = assigned_count + 1;
        }
        const roster_is_full = is(assigned_count, "larger_or_equal_than", worker_count_wanted);
        if (roster_is_full) {
            return;
        }
        for (const unit of civilians) {
            const current_kind = get_property(unit_job(unit), "kind");
            const already_on_job = is(current_kind, "equal_to", "basic_inventory_management");
            if (already_on_job) {
                continue;
            }
            const unit_is_solo = is(current_kind, "equal_to", "solo");
            if (unit_is_solo) {
                continue;
            }
            const unit_can_run_job = is_boolean(unit_can_take(unit, "basic_inventory_management"), true);
            if (not(unit_can_run_job)) {
                continue;
            }
            apply_job(unit, job);
            assigned_count = assigned_count + 1;
            const roster_filled = is(assigned_count, "larger_or_equal_than", worker_count_wanted);
            if (roster_filled) {
                return;
            }
        }
    },
};
