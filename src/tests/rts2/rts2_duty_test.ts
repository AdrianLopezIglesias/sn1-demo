import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { is_missing } from "../../03_helpers/sn1/is";
import { apply_job, unit_job } from "../../03_helpers/rts2/rts2_duty";
import { empty_manager, spawn_duty_unit } from "./support/rts2_test_world";

test("apply_job_writes_idle_on_civilian", () => {
    const manager = empty_manager();
    const unit = spawn_duty_unit(manager, "civilian", ["harvester"], null);
    const accepted = apply_job(unit, {
        kind: "idle",
        base_id: 11,
    });
    const job = unit_job(unit);
    const kind = get_property(job, "kind");
    const base_id = get_property(job, "base_id");
    const kind_is_idle = is(kind, "equal_to", "idle");
    const base_is_eleven = is(base_id, "equal_to", 11);
    equal(accepted, true);
    equal(kind_is_idle, true);
    equal(base_is_eleven, true);
});

test("apply_job_writes_basic_inventory_management_on_civilian", () => {
    const manager = empty_manager();
    const unit = spawn_duty_unit(manager, "civilian", ["harvester"], null);
    const accepted = apply_job(unit, {
        kind: "basic_inventory_management",
        base_id: 11,
        desires: [
            {
                beneficiary_id: 11,
                resource_ids: ["sun"],
                quantity: 10,
                priority: 4,
            },
        ],
    });
    const job = unit_job(unit);
    const kind = get_property(job, "kind");
    const base_id = get_property(job, "base_id");
    const sun_quantity = get_property(job, "desires.0.quantity");
    const kind_is_basic_inventory = is(kind, "equal_to", "basic_inventory_management");
    const base_is_eleven = is(base_id, "equal_to", 11);
    const sun_is_ten = is(sun_quantity, "equal_to", 10);
    equal(accepted, true);
    equal(kind_is_basic_inventory, true);
    equal(base_is_eleven, true);
    equal(sun_is_ten, true);
});

test("apply_job_rejects_follow_on_civilian", () => {
    const manager = empty_manager();
    const unit = spawn_duty_unit(manager, "civilian", ["harvester"], null);
    const accepted = apply_job(unit, { kind: "follow_unit", unit_id: 5 });
    const job = unit_job(unit);
    const job_is_missing = is_missing(job);
    equal(accepted, false);
    equal(job_is_missing, true);
});

test("apply_job_rejects_harvest_on_soldier", () => {
    const manager = empty_manager();
    const unit = spawn_duty_unit(manager, "soldier", ["soldier"], {
        kind: "explore_and_conquest_near_base",
        base_id: 8,
    });
    const accepted = apply_job(unit, {
        kind: "basic_inventory_management",
        base_id: 8,
        desires: [],
    });
    const job = unit_job(unit);
    const kind = get_property(job, "kind");
    const kind_stays_explore = is(kind, "equal_to", "explore_and_conquest_near_base");
    equal(accepted, false);
    equal(kind_stays_explore, true);
});
