import type { entity_type } from "../../../01_types/entity";
import { sees_entity } from "../../../03_helpers/rts2/rts2_sight";
import type { entity_manager_definition } from "../../../02_engine/entity_manager";
import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import type { rts2_resource_id_type } from "../../../01_types/rts2/rts2_resource_id";
import { goal_score } from "../../../01_types/goal_score";
import { idle_proposal, type rts2_goal_proposal_type } from "../../../01_types/rts2/rts2_resolver";
import { desire_basic_score, product_goal_score } from "../../../03_helpers/ai/product_goal_score";
import { score_from_range } from "../../../03_helpers/ai/score_from_range";
import { distance, get_entity_center } from "../../../03_helpers/math/geometry";
import { all_of, any_of } from "../../../03_helpers/sn1/any_of";
import { is } from "../../../03_helpers/sn1/is";
import { get_property } from "../../../03_helpers/sn1/get_property";
import { is_array, is_boolean, is_missing, is_number, is_string } from "../../../03_helpers/sn1/is";
import { not } from "../../../03_helpers/sn1/not";
import { unit_job } from "../../../03_helpers/rts2/rts2_duty";
import { director_desire_strictness } from "../../../03_helpers/rts2/rts2_director_desire_strictness";
import { crafter_common_amount, crafter_intake_slots, nearest_transformer } from "../../../03_helpers/rts2/rts2_crafter";
import { owned_base_sockets } from "../../../09_systems/director/director_helpers";
import {
    copy_resource_ids,
    desire_haul_resource_id,
    held_resource_amount,
    held_resource_ids_amount,
    self_want_quantity,
    unit_desire_rows,
} from "../../../03_helpers/rts2/rts2_desire";
import {
    can_pick,
    drop_at_base_proposal,
    pick_resource_proposal,
    type resource_source_type,
} from "../../../03_helpers/rts2/rts2_resource_harvest";
import { heard_claimed_ids } from "../../../03_helpers/rts2/rts2_harvest_call";
import { live_buy_is_allowed, live_market_is_enabled } from "../../../11_market/live_bridge";

const hot_water: rts2_resource_id_type = "hot_water";
const best_transformer_beneficiary = "best_transformer";
const best_base_beneficiary = "best_base";

const trip_close_distance = 200;
const trip_far_distance = 3000;
const extra_min = 1;
const claimed_spawner_score_factor = 0.75;

type harvest_drop_target_type = {
    base: entity_type;
    dist: number;
};

function transformer_heats_water(entity: entity_type): boolean {
    const auto_skill_id = get_property(entity, "components.rts2_crafter.auto_skill_id");
    return is(auto_skill_id, "equal_to", "heat_water");
}

function harvest_drop_target_from_entity(entity: entity_type, target: entity_type): harvest_drop_target_type | null {
    const target_has_no_location = is_missing(target, "components.location");
    if (target_has_no_location) {
        return null;
    }
    const from = get_entity_center(entity);
    const to = get_entity_center(target);
    const dist = distance(from.x, from.y, to.x, to.y);
    return {
        base: target,
        dist,
    };
}

function harvest_drop_target_from_id(
    manager: entity_manager_definition,
    entity: entity_type,
    beneficiary_id: unknown,
): harvest_drop_target_type | null {
    if (not(is_number(beneficiary_id))) {
        return null;
    }
    const drop_base_id = Number(beneficiary_id);
    const base = manager.get(drop_base_id);
    if (is_missing(base)) {
        return null;
    }
    return harvest_drop_target_from_entity(entity, base);
}

function best_transformer_drop_target(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_ids: rts2_resource_id_type[],
    requested_quantity: number,
    pick_priority: number,
): harvest_drop_target_type | null {
    const unit_has_no_location = is_missing(entity, "components.location");
    if (unit_has_no_location) {
        return null;
    }
    let champion: harvest_drop_target_type | null = null;
    let champion_score = 0;
    for (const transformer of manager.query(["rts2_crafter", "mana", "location"])) {
        const transformer_cooks_water = transformer_heats_water(transformer);
        if (not(transformer_cooks_water)) {
            continue;
        }
        const drop_target = harvest_drop_target_from_entity(entity, transformer);
        if (is_missing(drop_target)) {
            continue;
        }
        const intake_slots = crafter_intake_slots(transformer);
        const intake_is_full = is(intake_slots, "lower_or_equal_than", 0);
        if (intake_is_full) {
            continue;
        }
        const beneficiary_held = held_resource_ids_amount(transformer, resource_ids);
        const desire_is_closed = is(beneficiary_held, "larger_or_equal_than", requested_quantity);
        if (desire_is_closed) {
            continue;
        }
        const transformer_score = product_goal_score(desire_basic_score, drop_target.dist, pick_priority, requested_quantity, beneficiary_held);
        const transformer_wins = is(transformer_score, "larger_than", champion_score);
        if (not(transformer_wins)) {
            continue;
        }
        champion_score = transformer_score;
        champion = drop_target;
    }
    return champion;
}

function best_base_drop_target(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_ids: rts2_resource_id_type[],
    requested_quantity: number,
    pick_priority: number,
): harvest_drop_target_type | null {
    const team_id = get_property(entity, "components.team.id");
    if (not(is_string(team_id))) {
        return null;
    }
    const unit_has_no_location = is_missing(entity, "components.location");
    if (unit_has_no_location) {
        return null;
    }
    let champion: harvest_drop_target_type | null = null;
    let champion_score = 0;
    const kitchens = owned_base_sockets(manager, String(team_id));
    for (const kitchen of kitchens) {
        const kitchen_has_no_bag = is_missing(kitchen, "components.mana");
        if (kitchen_has_no_bag) {
            continue;
        }
        const drop_target = harvest_drop_target_from_entity(entity, kitchen);
        if (is_missing(drop_target)) {
            continue;
        }
        const beneficiary_held = held_resource_ids_amount(kitchen, resource_ids);
        const desire_is_closed = is(beneficiary_held, "larger_or_equal_than", requested_quantity);
        if (desire_is_closed) {
            continue;
        }
        const kitchen_score = product_goal_score(desire_basic_score, drop_target.dist, pick_priority, requested_quantity, beneficiary_held);
        const kitchen_wins = is(kitchen_score, "larger_than", champion_score);
        if (not(kitchen_wins)) {
            continue;
        }
        champion_score = kitchen_score;
        champion = drop_target;
    }
    return champion;
}

function harvest_drop_target(
    manager: entity_manager_definition,
    entity: entity_type,
    beneficiary_id: unknown,
    resource_ids: rts2_resource_id_type[],
    requested_quantity: number,
    pick_priority: number,
): harvest_drop_target_type | null {
    const beneficiary_is_best_transformer = is(beneficiary_id, "equal_to", best_transformer_beneficiary);
    if (beneficiary_is_best_transformer) {
        return best_transformer_drop_target(manager, entity, resource_ids, requested_quantity, pick_priority);
    }
    const beneficiary_is_best_base = is(beneficiary_id, "equal_to", best_base_beneficiary);
    if (beneficiary_is_best_base) {
        return best_base_drop_target(manager, entity, resource_ids, requested_quantity, pick_priority);
    }
    return harvest_drop_target_from_id(manager, entity, beneficiary_id);
}

function source_id_is_claimed(claimed_ids: readonly number[], source_id: number): boolean {
    for (const claimed_id of claimed_ids) {
        const id_matches = is(claimed_id, "equal_to", source_id);
        if (id_matches) {
            return true;
        }
    }
    return false;
}

function harvest_pick_source(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_id: rts2_resource_id_type,
    claimed_ids: readonly number[],
): resource_source_type | null {
    const resource_is_hot_water = is(resource_id, "equal_to", hot_water);
    if (resource_is_hot_water) {
        const transformer = nearest_transformer(manager, entity);
        if (is_missing(transformer)) {
            return null;
        }
        const stored_hot_water = crafter_common_amount(transformer, hot_water);
        const transformer_is_empty = is(stored_hot_water, "lower_or_equal_than", 0);
        if (transformer_is_empty) {
            return null;
        }
        const market_is_on = live_market_is_enabled();
        const can_pay_for_hot_water = live_buy_is_allowed(manager, entity.id, transformer.id, hot_water);
        const cannot_pay_for_hot_water = all_of(market_is_on, not(can_pay_for_hot_water));
        if (cannot_pay_for_hot_water) {
            return null;
        }
        const from = get_entity_center(entity);
        const to = get_entity_center(transformer);
        const dist = distance(from.x, from.y, to.x, to.y);
        return {
            id: transformer.id,
            resource_id: hot_water,
            dist,
        };
    }
    const generators = manager.query(["rts2_mana_generator", "location"]);
    const my = get_entity_center(entity);
    let free_source: resource_source_type | null = null;
    let any_source: resource_source_type | null = null;
    for (const gen_ent of generators) {
        const gen_resource_id = get_property(gen_ent, "components.rts2_mana_generator.resource_id");
        const resource_matches = is(gen_resource_id, "equal_to", resource_id);
        if (not(resource_matches)) {
            continue;
        }
        // She only knows spawners in rooms she has walked into.
        if (!sees_entity(manager, entity, gen_ent)) {
            continue;
        }
        const stored = get_property(gen_ent, "components.rts2_mana_generator.stored", 0);
        if (not(is_number(stored))) {
            continue;
        }
        const generator_is_empty = is(stored, "lower_or_equal_than", 0);
        if (generator_is_empty) {
            continue;
        }
        const to = get_entity_center(gen_ent);
        const dist = distance(my.x, my.y, to.x, to.y);
        const source = {
            id: gen_ent.id,
            resource_id,
            dist,
        };
        const any_is_missing = is_missing(any_source);
        let any_is_closer = false;
        if (not(any_is_missing)) {
            any_is_closer = is(dist, "lower_than", any_source.dist);
        }
        const any_should_update = any_of(any_is_missing, any_is_closer);
        if (any_should_update) {
            any_source = source;
        }
        const source_is_claimed = source_id_is_claimed(claimed_ids, gen_ent.id);
        if (source_is_claimed) {
            continue;
        }
        const free_is_missing = is_missing(free_source);
        let free_is_closer = false;
        if (not(free_is_missing)) {
            free_is_closer = is(dist, "lower_than", free_source.dist);
        }
        const free_should_update = any_of(free_is_missing, free_is_closer);
        if (free_should_update) {
            free_source = source;
        }
    }
    if (not(is_missing(free_source))) {
        return free_source;
    }
    return any_source;
}

function drop_harvest_proposal(
    entity: entity_type,
    drop_target: harvest_drop_target_type | null,
    haul_resource_id: rts2_resource_id_type,
    extra_amount: number,
    deficit_amount: number,
    pick_priority: number,
    requested_quantity: number,
    beneficiary_held: number,
): rts2_goal_proposal_type {
    const idle_goal = idle_proposal();
    if (is_missing(drop_target)) {
        return idle_goal;
    }
    const dist = drop_target.dist;
    const drop_base_id = drop_target.base.id;
    let drop_amount = extra_amount;
    const extra_is_above_deficit = is(drop_amount, "larger_than", deficit_amount);
    if (extra_is_above_deficit) {
        drop_amount = deficit_amount;
    }
    const transformer_intake = crafter_intake_slots(drop_target.base);
    const target_is_transformer = not(is_missing(drop_target.base, "components.rts2_crafter"));
    if (target_is_transformer) {
        const intake_is_full = is(transformer_intake, "lower_or_equal_than", 0);
        if (intake_is_full) {
            return idle_goal;
        }
        const drop_is_above_intake = is(drop_amount, "larger_than", transformer_intake);
        if (drop_is_above_intake) {
            drop_amount = transformer_intake;
        }
    }
    const drop_score = product_goal_score(desire_basic_score, dist, pick_priority, requested_quantity, beneficiary_held);
    return drop_at_base_proposal(entity, drop_base_id, [{ resource_id: haul_resource_id, amount: drop_amount }], goal_score(drop_score));
}

function simple_harvest_proposal_for_desire(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_ids: rts2_resource_id_type[],
    requested_quantity: number,
    pick_priority: number,
    beneficiary_id: unknown,
    claimed_ids: readonly number[],
): rts2_goal_proposal_type {
    const idle_goal = idle_proposal();
    const haul_resource_id = desire_haul_resource_id(resource_ids);
    if (is_missing(haul_resource_id)) {
        return idle_goal;
    }
    const beneficiary_is_best_transformer = is(beneficiary_id, "equal_to", best_transformer_beneficiary);
    const beneficiary_is_best_base = is(beneficiary_id, "equal_to", best_base_beneficiary);
    const drop_target = harvest_drop_target(manager, entity, beneficiary_id, resource_ids, requested_quantity, pick_priority);
    const drop_target_is_missing = is_missing(drop_target);
    const beneficiary_is_scored = any_of(beneficiary_is_best_transformer, beneficiary_is_best_base);
    const scored_target_is_missing = all_of(beneficiary_is_scored, drop_target_is_missing);
    if (scored_target_is_missing) {
        return idle_goal;
    }
    const drop_target_is_ready = not(drop_target_is_missing);
    let beneficiary_held = 0;
    let deficit_amount = requested_quantity;
    if (drop_target_is_ready) {
        if (is_missing(drop_target)) {
            return idle_goal;
        }
        beneficiary_held = held_resource_ids_amount(drop_target.base, resource_ids);
        deficit_amount = requested_quantity - beneficiary_held;
    }
    const deficit_is_below_zero = is(deficit_amount, "lower_than", 0);
    if (deficit_is_below_zero) {
        deficit_amount = 0;
    }
    const desire_is_closed = is(deficit_amount, "lower_or_equal_than", 0);
    const closed_drop_desire = all_of(drop_target_is_ready, desire_is_closed);
    if (closed_drop_desire) {
        return idle_goal;
    }
    const held_amount = held_resource_amount(entity, haul_resource_id);
    const rows = unit_desire_rows(entity);
    const keep_amount = self_want_quantity(rows, entity.id, haul_resource_id);
    let extra_amount = held_amount - keep_amount;
    const extra_is_below_zero = is(extra_amount, "lower_than", 0);
    if (extra_is_below_zero) {
        extra_amount = 0;
    }
    const has_extra = is(extra_amount, "larger_than", 0);
    const unit_can_pick = is_boolean(can_pick(entity), true);
    const must_dump_partial = all_of(has_extra, not(unit_can_pick));
    let extras_needed_to_drop = requested_quantity;
    if (drop_target_is_ready) {
        if (is_missing(drop_target)) {
            return idle_goal;
        }
        extras_needed_to_drop = score_from_range(drop_target.dist, trip_close_distance, trip_far_distance, extra_min, requested_quantity);
    }
    const extra_meets_range = is(extra_amount, "larger_or_equal_than", extras_needed_to_drop);
    let should_drop = extra_meets_range;
    if (must_dump_partial) {
        should_drop = true;
    }
    if (not(has_extra)) {
        should_drop = false;
    }
    if (not(drop_target_is_ready)) {
        should_drop = false;
    }
    if (should_drop) {
        return drop_harvest_proposal(
            entity,
            drop_target,
            haul_resource_id,
            extra_amount,
            deficit_amount,
            pick_priority,
            requested_quantity,
            beneficiary_held,
        );
    }
    if (not(unit_can_pick)) {
        return idle_goal;
    }
    const source = harvest_pick_source(manager, entity, haul_resource_id, claimed_ids);
    if (is_missing(source)) {
        return idle_goal;
    }
    let pick_amount = requested_quantity - extra_amount;
    const pick_amount_is_empty = is(pick_amount, "lower_or_equal_than", 0);
    if (pick_amount_is_empty) {
        return idle_goal;
    }
    let pick_score = product_goal_score(desire_basic_score, source.dist, pick_priority, requested_quantity, beneficiary_held);
    const source_is_claimed = source_id_is_claimed(claimed_ids, source.id);
    if (source_is_claimed) {
        pick_score = pick_score * claimed_spawner_score_factor;
    }
    return pick_resource_proposal(entity, source, pick_amount, goal_score(pick_score));
}

export const evaluate_simple_harvest_sun: goal_evaluator_type = (manager, entity, _rng, tick) => {
    const idle_goal = idle_proposal();
    const job = unit_job(entity);
    const job_kind = get_property(job, "kind");
    const job_is_basic_inventory = is(job_kind, "equal_to", "basic_inventory_management");
    if (not(job_is_basic_inventory)) {
        return idle_goal;
    }
    const unit_has_no_bag = is_missing(entity, "components.mana");
    if (unit_has_no_bag) {
        return idle_goal;
    }
    const unit_has_no_location = is_missing(entity, "components.location");
    if (unit_has_no_location) {
        return idle_goal;
    }
    const desires = get_property(job, "desires");
    if (not(is_array(desires))) {
        return idle_goal;
    }
    let listed_desires: unknown[] = [];
    if (is_array(desires)) {
        listed_desires = desires;
    }
    const job_base_id = get_property(job, "base_id");
    const how_strict_the_worker_takes_director_desires = director_desire_strictness(entity);
    let champion = idle_goal;
    // Which spawners teammates nearby told her they are heading to: read once for every desire.
    const claimed_ids = heard_claimed_ids(entity, tick);
    for (const desire of listed_desires) {
        const resource_ids = copy_resource_ids(get_property(desire, "resource_ids"));
        if (is_missing(resource_ids)) {
            continue;
        }
        const quantity = get_property(desire, "quantity");
        const priority = get_property(desire, "priority");
        if (not(is_number(quantity))) {
            continue;
        }
        if (not(is_number(priority))) {
            continue;
        }
        const beneficiary_id = get_property(desire, "beneficiary_id");
        const beneficiary_is_best_transformer = is(beneficiary_id, "equal_to", best_transformer_beneficiary);
        const beneficiary_is_best_base = is(beneficiary_id, "equal_to", best_base_beneficiary);
        const beneficiary_is_entity_id = is_number(beneficiary_id);
        let resolved_beneficiary_id: unknown = job_base_id;
        if (beneficiary_is_best_transformer) {
            resolved_beneficiary_id = best_transformer_beneficiary;
        }
        if (beneficiary_is_best_base) {
            resolved_beneficiary_id = best_base_beneficiary;
        }
        if (beneficiary_is_entity_id) {
            resolved_beneficiary_id = beneficiary_id;
        }
        const proposal = simple_harvest_proposal_for_desire(
            manager,
            entity,
            resource_ids,
            Number(quantity),
            Number(priority),
            resolved_beneficiary_id,
            claimed_ids,
        );
        const proposal_wins = is(proposal.score, "larger_than", champion.score);
        if (proposal_wins) {
            champion = proposal;
        }
    }
    const champion_is_idle = is(champion.goal.type, "equal_to", "idle");
    if (champion_is_idle) {
        return champion;
    }
    const scaled_score = champion.score * how_strict_the_worker_takes_director_desires;
    return {
        score: goal_score(scaled_score),
        goal: champion.goal,
    };
};
