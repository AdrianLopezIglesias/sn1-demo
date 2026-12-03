import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import { get_entity_center } from "../math/geometry";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_skill_id_type } from "../../01_types/rts2/rts2_skill";
import { get_rts2_skill } from "../../07_data/skills/skill_catalog";
import type { rts2_skill_definition_type } from "../../01_types/rts2/rts2_skill";
import type { rts2_craft_thread_type } from "../../01_types/components/rts2_crafter_component";
import { rts2_bag_held } from "./rts2_policy";
import { is } from "../sn1/is";
import { get_property } from "../sn1/get_property";
import { is_array, is_missing, is_number, is_string } from "../sn1/is";
import { not } from "../sn1/not";
import { desire_lists_resource } from "./rts2_desire";
import { needs_plan, type needs_plan_type } from "./rts2_needs_plan";
import { unit_needs_input } from "./rts2_unit_needs";

function thread_held(thread_bag: Partial<Record<rts2_resource_id_type, number>>): number {
    let held = 0;
    for (const amount of Object.values(thread_bag)) {
        if (is_missing(amount)) {
            continue;
        }
        held += amount;
    }
    return held;
}

// A station is a crafter that stands still (a water heater, a base).
// A worker can also carry a crafter, to brew for themself; that worker is not a station.
export function crafter_is_station(entity: entity_type): boolean {
    const has_crafter = not(is_missing(entity, "components.rts2_crafter"));
    const is_worker = not(is_missing(entity, "components.rts2_duty"));
    return has_crafter && not(is_worker);
}

export function crafter_reserved_held(entity: entity_type): number {
    const crafter = entity.components.rts2_crafter;
    if (is_missing(crafter)) {
        return 0;
    }
    let reserved = 0;
    for (const thread of crafter.threads) {
        reserved += thread_held(thread.bag);
    }
    return reserved;
}

export function crafter_used_slots(entity: entity_type): number {
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return 0;
    }
    return rts2_bag_held(bag) + crafter_reserved_held(entity);
}

export function crafter_free_slots(entity: entity_type): number {
    const crafter = entity.components.rts2_crafter;
    if (is_missing(crafter)) {
        return 0;
    }
    const used = crafter_used_slots(entity);
    const free = crafter.slot_cap - used;
    if (is(free, "lower_than", 0)) {
        return 0;
    }
    return free;
}

export function crafter_intake_slots(entity: entity_type): number {
    const free = crafter_free_slots(entity);
    const intake = free - 1;
    const intake_is_below_zero = is(intake, "lower_than", 0);
    if (intake_is_below_zero) {
        return 0;
    }
    return intake;
}

export function transformer_thread_is_running(entity: entity_type): boolean {
    const crafter = entity.components.rts2_crafter;
    if (is_missing(crafter)) {
        return false;
    }
    for (const thread of crafter.threads) {
        if (is(thread.skill_id, "equal_to", "heat_water")) {
            return true;
        }
    }
    return false;
}

export function nearest_transformer(manager: entity_manager_definition, entity: entity_type): entity_type | null {
    if (is_missing(entity.components.location)) {
        return null;
    }
    const my = get_entity_center(entity);
    let best: entity_type | null = null;
    let best_dist = Number.POSITIVE_INFINITY;
    for (const crafter_ent of manager.query(["rts2_crafter", "mana", "location"])) {
        const crafter = crafter_ent.components.rts2_crafter;
        if (is_missing(crafter)) {
            continue;
        }
        if (is(crafter.auto_skill_id, "different_than", "heat_water")) {
            continue;
        }
        const to = get_entity_center(crafter_ent);
        const dist = Math.hypot(to.x - my.x, to.y - my.y);
        if (is(dist, "lower_than", best_dist)) {
            best_dist = dist;
            best = crafter_ent;
        }
    }
    return best;
}

export function crafter_common_amount(entity: entity_type, resource_id: rts2_resource_id_type): number {
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return 0;
    }
    const held = bag[resource_id];
    if (is_missing(held)) {
        return 0;
    }
    return held;
}

function crafter_provides(entity: entity_type, resource_id: rts2_resource_id_type): boolean {
    const crafter = entity.components.rts2_crafter;
    if (is_missing(crafter)) {
        return false;
    }
    for (const provided of crafter.provides) {
        if (is(provided, "equal_to", resource_id)) {
            return true;
        }
    }
    return false;
}

function take_from_common(entity: entity_type, resource_id: rts2_resource_id_type, amount: number): boolean {
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return false;
    }
    const held = crafter_common_amount(entity, resource_id);
    if (is(held, "lower_than", amount)) {
        return false;
    }
    bag[resource_id] = held - amount;
    return true;
}

function add_to_common(entity: entity_type, resource_id: rts2_resource_id_type, amount: number): boolean {
    const bag = entity.components.mana;
    if (is_missing(bag)) {
        return false;
    }
    const free = crafter_free_slots(entity);
    if (is(free, "lower_than", amount)) {
        return false;
    }
    const held = crafter_common_amount(entity, resource_id);
    bag[resource_id] = held + amount;
    return true;
}

function skill_id_is_listed(listed_ids: readonly rts2_skill_id_type[], skill_id: unknown): boolean {
    for (const listed_id of listed_ids) {
        const skill_matches = is(listed_id, "equal_to", skill_id);
        if (skill_matches) {
            return true;
        }
    }
    return false;
}

export function crafter_skill_ids(entity: entity_type): rts2_skill_id_type[] {
    const ids: rts2_skill_id_type[] = [];
    const auto_skill_id = get_property(entity, "components.rts2_crafter.auto_skill_id");
    if (is_string(auto_skill_id)) {
        ids.push(auto_skill_id as rts2_skill_id_type);
    }
    const listed_skills = get_property(entity, "components.rts2_skills.skills");
    let skills: unknown[] = [];
    if (is_array(listed_skills)) {
        skills = listed_skills;
    }
    for (const listed_id of skills) {
        if (not(is_string(listed_id))) {
            continue;
        }
        const already_listed = skill_id_is_listed(ids, listed_id);
        if (already_listed) {
            continue;
        }
        ids.push(listed_id as rts2_skill_id_type);
    }
    return ids;
}

function crafter_output_in_progress(entity: entity_type, resource_id: rts2_resource_id_type): number {
    const crafter = entity.components.rts2_crafter;
    if (is_missing(crafter)) {
        return 0;
    }
    let in_progress_amount = 0;
    for (const thread of crafter.threads) {
        const thread_skill_id = thread.skill_id;
        if (is_missing(thread_skill_id)) {
            continue;
        }
        const thread_skill = get_rts2_skill(thread_skill_id);
        if (is_missing(thread_skill)) {
            continue;
        }
        const output_matches = is(thread_skill.recipe.output.resource_id, "equal_to", resource_id);
        if (not(output_matches)) {
            continue;
        }
        in_progress_amount = in_progress_amount + thread_skill.recipe.output.amount;
    }
    return in_progress_amount;
}

// Runs for every crafter on every tick, so it reads the table in place instead of copying it (unit_desire_rows).
function crafter_own_output_demand(crafter: entity_type, resource_id: rts2_resource_id_type): number {
    const rows = crafter.components.desire_table?.rows;
    if (!Array.isArray(rows)) {
        return 0;
    }
    let target_quantity = 0;
    for (const row of rows) {
        const source_is_known = row?.source === "self" || row?.source === "director" || row?.source === "user";
        if (is_missing(row) || not(source_is_known) || not(is_array(row.resource_ids)) || not(is_number(row.quantity))) {
            continue;
        }
        const lists_output = desire_lists_resource(row.resource_ids, resource_id);
        if (not(lists_output)) {
            continue;
        }
        const row_is_for_crafter = is(row.beneficiary_id, "equal_to", crafter.id);
        if (not(row_is_for_crafter)) {
            continue;
        }
        const quantity_is_higher = is(row.quantity, "larger_than", target_quantity);
        if (quantity_is_higher) {
            target_quantity = row.quantity;
        }
    }
    return target_quantity;
}

function crafter_output_is_needed(entity: entity_type, skill: rts2_skill_definition_type): boolean {
    const crafter_has_no_controller = is_missing(entity, "components.controllable");
    const crafter_is_worker = not(is_missing(entity, "components.rts2_duty"));
    if (crafter_has_no_controller && not(crafter_is_worker)) {
        return true;
    }
    const output_resource_id = skill.recipe.output.resource_id;
    const demand = crafter_own_output_demand(entity, output_resource_id);
    const held = crafter_common_amount(entity, output_resource_id);
    const in_progress = crafter_output_in_progress(entity, output_resource_id);
    const supply = held + in_progress;
    return is(supply, "lower_than", demand);
}

// Workers plan by worth. Stations and bases keep their fixed skill order.
export function crafter_plans_by_worth(entity: entity_type): boolean {
    const has_crafter = not(is_missing(entity, "components.rts2_crafter"));
    const is_worker = not(is_missing(entity, "components.rts2_duty"));
    return has_crafter && is_worker;
}

// How many of her units a craft holds on this run. Gifts leave these alone.
export function craft_claimed_amount(entity: entity_type, resource_id: rts2_resource_id_type): number {
    if (not(crafter_plans_by_worth(entity))) {
        return 0;
    }
    const amount = entity.components.rts2_crafter?.claims?.[resource_id];
    if (is_missing(amount)) {
        return 0;
    }
    return amount!;
}

// What her plan was made from: her threads, her banking, her recipes and which goods she holds at all, kept as plain lists to compare against.
type plan_inputs_type = {
    held_ids: string[];
    skill_ids: unknown[];
    banking: unknown;
    skill_key: string;
};

type cached_plan_type = { knobs: unknown; inputs: plan_inputs_type; plan: needs_plan_type; made_at: number };

// Her last plan, kept until it is needs_plan_refresh_ticks old or something substantial changes:
// her threads, knobs, recipes or banking, or a good appearing in or running out of her bag.
// How much she holds of each good and the prices she has heard are picked up at the next refresh. Planning every tick is too slow.
const cached_plans = new WeakMap<entity_type, cached_plan_type>();
const needs_plan_refresh_ticks = 180;

// The tick plans age against. Helpers are not handed the tick, so rts2_craft_system sets it on each run.
let needs_plan_tick = 0;

export function set_needs_plan_tick(tick: number): void {
    needs_plan_tick = tick;
}

const empty_plan: needs_plan_type = { priorities: [], crafts: [], claimed: {} };

function held_ids(entity: entity_type): string[] {
    const bag = (entity.components.mana ?? {}) as Record<string, number>;
    const ids: string[] = [];
    for (const id in bag) {
        if (bag[id]! > 0) {
            ids.push(id);
        }
    }
    return ids;
}

function plan_inputs(entity: entity_type): plan_inputs_type {
    return {
        held_ids: held_ids(entity),
        skill_ids: (entity.components.rts2_crafter?.threads ?? []).map((thread) => thread.skill_id),
        banking: entity.components.banking?.value,
        skill_key: crafter_skill_ids(entity).join(","),
    };
}

// True when nothing substantial changed since the plan was made: same threads, banking, recipes, and the same goods held.
function plan_inputs_unchanged(entity: entity_type, inputs: plan_inputs_type): boolean {
    if (entity.components.banking?.value !== inputs.banking) {
        return false;
    }
    const threads = entity.components.rts2_crafter?.threads ?? [];
    if (threads.length !== inputs.skill_ids.length) {
        return false;
    }
    for (let i = 0; i < threads.length; i++) {
        if (threads[i]!.skill_id !== inputs.skill_ids[i]) {
            return false;
        }
    }
    const bag = (entity.components.mana ?? {}) as Record<string, number>;
    let index = 0;
    for (const id in bag) {
        if (!(bag[id]! > 0)) {
            continue;
        }
        if (inputs.held_ids[index] !== id) {
            return false;
        }
        index = index + 1;
    }
    if (index !== inputs.held_ids.length) {
        return false;
    }
    return crafter_skill_ids(entity).join(",") === inputs.skill_key;
}

// The worker's needs plan: what she wants, and which crafts she can start now.
export function unit_needs_plan(entity: entity_type): needs_plan_type {
    const knobs = entity.components.desire_knobs;
    const cached = cached_plans.get(entity);
    const age = cached === undefined ? 0 : needs_plan_tick - cached.made_at;
    const still_fresh =
        cached !== undefined && age >= 0 && age < needs_plan_refresh_ticks && cached.knobs === knobs && plan_inputs_unchanged(entity, cached.inputs);
    if (still_fresh) {
        return cached!.plan;
    }
    const input = unit_needs_input(entity, crafter_skill_ids(entity));
    const plan = input === null ? empty_plan : needs_plan(input);
    cached_plans.set(entity, { knobs, inputs: plan_inputs(entity), plan, made_at: needs_plan_tick });
    return plan;
}

// A worker starts the most valuable craft whose ingredients are all in her bag.
// A craft that cannot start yet holds nothing, so it never blocks a cheaper one that can.
function start_planned_thread(entity: entity_type): boolean {
    const plan = unit_needs_plan(entity);
    entity.components.rts2_crafter!.claims = plan.claimed;
    const first = plan.crafts[0];
    if (first === undefined) {
        return false;
    }
    return begin_crafter_thread(entity, first.skill_id);
}

export function start_crafter_thread(entity: entity_type): boolean {
    if (crafter_plans_by_worth(entity)) {
        return start_planned_thread(entity);
    }
    const skill_ids = crafter_skill_ids(entity);
    for (const skill_id of skill_ids) {
        const started = start_crafter_thread_for_skill(entity, skill_id);
        if (started) {
            return true;
        }
    }
    return false;
}

function start_crafter_thread_for_skill(entity: entity_type, skill_id: rts2_skill_id_type): boolean {
    const crafter = entity.components.rts2_crafter;
    if (is_missing(crafter)) {
        return false;
    }
    const skill = get_rts2_skill(skill_id);
    if (is_missing(skill)) {
        return false;
    }
    const output_is_needed = crafter_output_is_needed(entity, skill);
    if (not(output_is_needed)) {
        return false;
    }
    return begin_crafter_thread(entity, skill_id);
}

// Moves the recipe's ingredients from the bag into a free thread and starts it.
function begin_crafter_thread(entity: entity_type, skill_id: rts2_skill_id_type): boolean {
    const crafter = entity.components.rts2_crafter;
    if (is_missing(crafter)) {
        return false;
    }
    const skill = get_rts2_skill(skill_id);
    if (is_missing(skill)) {
        return false;
    }
    let free_thread = null as (typeof crafter.threads)[0] | null;
    for (const thread of crafter.threads) {
        if (is_missing(thread.skill_id)) {
            free_thread = thread;
            break;
        }
    }
    if (is_missing(free_thread)) {
        return false;
    }
    let non_provided_need = 0;
    for (const [id, need] of Object.entries(skill.recipe.inputs)) {
        const resource_id = id as rts2_resource_id_type;
        const amount = need;
        if (is_missing(amount)) {
            continue;
        }
        if (crafter_provides(entity, resource_id)) {
            continue;
        }
        const held = crafter_common_amount(entity, resource_id);
        if (is(held, "lower_than", amount)) {
            return false;
        }
        non_provided_need = non_provided_need + amount;
    }
    for (const [id, need] of Object.entries(skill.recipe.inputs)) {
        const resource_id = id as rts2_resource_id_type;
        const amount = need;
        if (is_missing(amount)) {
            continue;
        }
        if (crafter_provides(entity, resource_id)) {
            continue;
        }
        const took = take_from_common(entity, resource_id, amount);
        if (not(took)) {
            return false;
        }
        const reserved_in_thread = get_property(free_thread.bag, resource_id, 0);
        if (is_number(reserved_in_thread)) {
            free_thread.bag[resource_id] = reserved_in_thread + amount;
        }
    }
    const reserved_total = thread_held(free_thread.bag);
    const reserved_is_short = is(reserved_total, "lower_than", non_provided_need);
    if (reserved_is_short) {
        return false;
    }
    free_thread.skill_id = skill_id;
    free_thread.progress = 0;
    free_thread.outcome = undefined;
    return true;
}

export function finish_crafter_thread(
    entity: entity_type,
    skill_id: rts2_skill_id_type,
    thread: rts2_craft_thread_type,
): boolean {
    const skill = get_rts2_skill(skill_id);
    if (is_missing(skill)) {
        return false;
    }
    const saved_bag = thread.bag;
    const reserved_total = thread_held(saved_bag);
    const thread_has_no_reserved_inputs = is(reserved_total, "lower_or_equal_than", 0);
    if (thread_has_no_reserved_inputs) {
        thread.skill_id = null;
        thread.progress = 0;
        thread.bag = {};
        return true;
    }
    thread.skill_id = null;
    thread.progress = 0;
    thread.bag = {};
    thread.outcome = undefined;
    const output = skill.recipe.output;
    const added = add_to_common(entity, output.resource_id, output.amount);
    if (added) {
        return true;
    }
    thread.bag = saved_bag;
    thread.skill_id = skill_id;
    thread.outcome = "success";
    return false;
}

// A failed attempt: every input in the thread is lost, and nothing is made.
export function fail_crafter_thread(thread: rts2_craft_thread_type): void {
    thread.skill_id = null;
    thread.progress = 0;
    thread.bag = {};
    thread.outcome = undefined;
}
