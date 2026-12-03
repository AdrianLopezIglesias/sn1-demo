import { test } from "node:test";
import { equal } from "node:assert/strict";
import { is } from "../../03_helpers/sn1/is";
import { get_property } from "../../03_helpers/sn1/get_property";
import { is_missing } from "../../03_helpers/sn1/is";
import { default_job, job_kind_allowed, jobs_for, roles_for } from "../../07_data/identities/identity_catalog";

test("civilian_roles_are_harvester", () => {
    const roles = roles_for("civilian");
    const first_role = roles[0];
    const role_is_harvester = is(first_role, "equal_to", "harvester");
    const role_count = roles.length;
    const has_one_role = is(role_count, "equal_to", 1);
    equal(role_is_harvester, true);
    equal(has_one_role, true);
});

test("tank_roles_are_soldier", () => {
    const roles = roles_for("tank");
    const first_role = roles[0];
    const role_is_soldier = is(first_role, "equal_to", "soldier");
    equal(role_is_soldier, true);
});

test("civilian_jobs_are_idle_solo_and_basic_inventory", () => {
    const jobs = jobs_for("civilian");
    const job_count = jobs.length;
    const has_idle = jobs.includes("idle");
    const has_solo = jobs.includes("solo");
    const has_basic_inventory = jobs.includes("basic_inventory_management");
    equal(is(job_count, "equal_to", 3), true);
    equal(has_idle, true);
    equal(has_solo, true);
    equal(has_basic_inventory, true);
});

test("harvester_can_take_idle_job", () => {
    const allowed = job_kind_allowed({ kind: "idle", base_id: 7 }, ["harvester"]);
    equal(allowed, true);
});

test("tank_jobs_do_not_include_harvest", () => {
    const jobs = jobs_for("tank");
    const has_basic_inventory = jobs.includes("basic_inventory_management");
    const has_explore = jobs.includes("explore_and_conquest_near_base");
    equal(has_basic_inventory, false);
    equal(has_explore, true);
});

test("harvester_cannot_take_follow_job", () => {
    const allowed = job_kind_allowed({ kind: "follow_unit", unit_id: 3 }, ["harvester"]);
    equal(allowed, false);
});

test("soldier_can_take_explore_job", () => {
    const allowed = job_kind_allowed({ kind: "explore_and_conquest_near_base", base_id: 4 }, ["soldier"]);
    equal(allowed, true);
});

test("missing_job_is_allowed", () => {
    const allowed = job_kind_allowed(null, ["harvester"]);
    equal(allowed, true);
});

test("civilian_default_job_is_solo_when_base_is_known", () => {
    const job = default_job("civilian", { base_id: 7, color: null });
    const kind = get_property(job, "kind");
    const base_id = get_property(job, "base_id");
    const kind_is_solo = is(kind, "equal_to", "solo");
    const base_is_seven = is(base_id, "equal_to", 7);
    const desires = get_property(job, "desires");
    equal(kind_is_solo, true);
    equal(is_missing(desires), true);
    equal(base_is_seven, true);
});

test("civilian_default_job_is_solo_when_base_is_missing", () => {
    const job = default_job("civilian", { base_id: null, color: null });
    const kind = get_property(job, "kind");
    const kind_is_solo = is(kind, "equal_to", "solo");
    const base_id = get_property(job, "base_id");
    const base_is_missing = is_missing(base_id);
    equal(kind_is_solo, true);
    equal(base_is_missing, true);
});

test("tank_default_job_is_defend_point_when_point_is_known", () => {
    const job = default_job("tank", { base_id: 2, color: null, x: 40, y: 80 });
    const kind = get_property(job, "kind");
    const x = get_property(job, "x");
    const y = get_property(job, "y");
    const kind_is_defend = is(kind, "equal_to", "defend_point");
    const x_is_forty = is(x, "equal_to", 40);
    const y_is_eighty = is(y, "equal_to", 80);
    equal(kind_is_defend, true);
    equal(x_is_forty, true);
    equal(y_is_eighty, true);
});

test("soldier_default_job_is_explore", () => {
    const job = default_job("soldier", { base_id: 9, color: null });
    const kind = get_property(job, "kind");
    const base_id = get_property(job, "base_id");
    const kind_is_explore = is(kind, "equal_to", "explore_and_conquest_near_base");
    const base_is_nine = is(base_id, "equal_to", 9);
    equal(kind_is_explore, true);
    equal(base_is_nine, true);
});
