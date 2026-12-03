import type { entity_type } from "../../../01_types/entity";
import { heard_trade_wants, middleman_wants } from "../../../03_helpers/rts2/rts2_trade_picks";
import { sees_entity } from "../../../03_helpers/rts2/rts2_sight";
import { rts2_gens_of_resource } from "../../../03_helpers/rts2/rts2_spatial_cache";
import type { entity_manager_definition } from "../../../02_engine/entity_manager";
import { type goal_evaluator_type } from "../../../01_types/goal_evaluator";
import type { rts2_resource_id_type } from "../../../01_types/rts2/rts2_resource_id";
import type { desire_row_type } from "../../../01_types/rts2/desire_table";
import { goal_score } from "../../../01_types/goal_score";
import { idle_proposal, type rts2_goal_proposal_type } from "../../../01_types/rts2/rts2_resolver";
import { inner_panic_score, product_goal_score } from "../../../03_helpers/ai/product_goal_score";
import { distance, get_entity_center } from "../../../03_helpers/math/geometry";
import { all_of, any_of } from "../../../03_helpers/sn1/any_of";
import { is } from "../../../03_helpers/sn1/is";
import { get_property } from "../../../03_helpers/sn1/get_property";
import { is_boolean, is_missing, is_number } from "../../../03_helpers/sn1/is";
import { not } from "../../../03_helpers/sn1/not";
import {
    crafter_common_amount,
    crafter_intake_slots,
    nearest_transformer,
    transformer_thread_is_running,
    unit_needs_plan,
} from "../../../03_helpers/rts2/rts2_crafter";
import {
    desire_haul_resource_id,
    held_resource_amount,
    held_resource_ids_amount,
    unit_desire_rows,
} from "../../../03_helpers/rts2/rts2_desire";
import {
    can_pick,
    drop_at_base_proposal,
    nearest_self_source,
    pick_resource_proposal,
    type resource_source_type,
} from "../../../03_helpers/rts2/rts2_resource_harvest";
import { distance_weight } from "../../../03_helpers/rts2/rts2_banking";
import { heard_claimed_ids } from "../../../03_helpers/rts2/rts2_harvest_call";
import { live_buy_is_allowed, live_market_is_enabled } from "../../../11_market/live_bridge";

const hot_water: rts2_resource_id_type = "hot_water";
const water: rts2_resource_id_type = "water";
const claimed_spawner_score_factor = 0.25;

function source_id_is_claimed(claimed_ids: readonly number[], source_id: number): boolean {
    for (const claimed_id of claimed_ids) {
        const id_matches = is(claimed_id, "equal_to", source_id);
        if (id_matches) {
            return true;
        }
    }
    return false;
}

// The nearest heater that has hot water ready and that she may take from.
function heater_hot_water_source(manager: entity_manager_definition, entity: entity_type): resource_source_type | null {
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

// The nearest spawner of this resource with something stored, preferring one no teammate nearby said she is heading to.
function nearest_generator_source(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_id: rts2_resource_id_type,
    claimed_ids: readonly number[],
): resource_source_type | null {
    const generators = rts2_gens_of_resource(manager, resource_id);
    const my = get_entity_center(entity);
    let free_source: resource_source_type | null = null;
    let any_source: resource_source_type | null = null;
    for (const gen_ent of generators) {
        const gen = gen_ent.components.rts2_mana_generator;
        if (is_missing(gen)) {
            continue;
        }
        // She only knows spawners in rooms she has walked into.
        if (!sees_entity(manager, entity, gen_ent)) {
            continue;
        }
        const stored = gen.stored;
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
        if (any_of(any_is_missing, any_is_closer)) {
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
        if (any_of(free_is_missing, free_is_closer)) {
            free_source = source;
        }
    }
    if (not(is_missing(free_source))) {
        return free_source;
    }
    return any_source;
}

function self_harvest_pick_source(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_id: rts2_resource_id_type,
    claimed_ids: readonly number[],
): resource_source_type | null {
    const resource_is_hot_water = is(resource_id, "equal_to", hot_water);
    if (resource_is_hot_water) {
        // Hot water comes from a heater or from a hot spring: she goes to whichever is closer.
        const heater = heater_hot_water_source(manager, entity);
        const spring = nearest_generator_source(manager, entity, hot_water, claimed_ids);
        if (is_missing(spring)) {
            return heater;
        }
        if (is_missing(heater)) {
            return spring;
        }
        const spring_is_closer = is(spring.dist, "lower_than", heater.dist);
        if (spring_is_closer) {
            return spring;
        }
        return heater;
    }
    const generator = nearest_generator_source(manager, entity, resource_id, claimed_ids);
    if (not(is_missing(generator))) {
        return generator;
    }
    return nearest_self_source(manager, entity, [resource_id], true);
}

// The worker wants hot water but the heater has none ready.
// It brings water to the heater (or fetches water first), so the heater can make some.
function feed_heater_proposal(
    manager: entity_manager_definition,
    entity: entity_type,
    claimed_ids: readonly number[],
    requested_quantity: number,
    pick_priority: number,
    held_amount: number,
): rts2_goal_proposal_type {
    const idle_goal = idle_proposal();
    const heater = nearest_transformer(manager, entity);
    if (is_missing(heater)) {
        return idle_goal;
    }
    const heater_is_heating = transformer_thread_is_running(heater);
    if (heater_is_heating) {
        return idle_goal;
    }
    const heater_has_water = is(crafter_common_amount(heater, water), "larger_than", 0);
    if (heater_has_water) {
        return idle_goal;
    }
    const intake_slots = crafter_intake_slots(heater);
    const heater_is_full = is(intake_slots, "lower_or_equal_than", 0);
    if (heater_is_full) {
        return idle_goal;
    }
    const held_water = held_resource_amount(entity, water);
    const holds_water = is(held_water, "larger_than", 0);
    if (holds_water) {
        const from = get_entity_center(entity);
        const to = get_entity_center(heater);
        const dist = distance(from.x, from.y, to.x, to.y);
        const drop_score = product_goal_score(inner_panic_score, dist, pick_priority, requested_quantity, held_amount, distance_weight(entity));
        return drop_at_base_proposal(entity, heater.id, [{ resource_id: water, amount: 1 }], goal_score(drop_score));
    }
    const unit_can_pick = is_boolean(can_pick(entity), true);
    if (not(unit_can_pick)) {
        return idle_goal;
    }
    const source = self_harvest_pick_source(manager, entity, water, claimed_ids);
    if (is_missing(source)) {
        return idle_goal;
    }
    const pick_score = product_goal_score(inner_panic_score, source.dist, pick_priority, requested_quantity, held_amount, distance_weight(entity));
    return pick_resource_proposal(entity, source, 1, goal_score(pick_score));
}

function self_harvest_proposal_for_desire(
    manager: entity_manager_definition,
    entity: entity_type,
    resource_ids: rts2_resource_id_type[],
    requested_quantity: number,
    pick_priority: number,
    claimed_ids: readonly number[],
    picked_sources: Map<rts2_resource_id_type, resource_source_type | null>,
): rts2_goal_proposal_type {
    const idle_goal = idle_proposal();
    const haul_resource_id = desire_haul_resource_id(resource_ids);
    if (is_missing(haul_resource_id)) {
        return idle_goal;
    }
    const held_amount = held_resource_ids_amount(entity, resource_ids);
    let deficit_amount = requested_quantity - held_amount;
    const deficit_is_below_zero = is(deficit_amount, "lower_than", 0);
    if (deficit_is_below_zero) {
        deficit_amount = 0;
    }
    const desire_is_closed = is(deficit_amount, "lower_or_equal_than", 0);
    if (desire_is_closed) {
        return idle_goal;
    }
    const haul_is_hot_water = is(haul_resource_id, "equal_to", hot_water);
    const holds_water = is(held_resource_amount(entity, water), "larger_than", 0);
    const unit_can_pick = is_boolean(can_pick(entity), true);
    const may_still_feed_heater = all_of(haul_is_hot_water, holds_water);
    if (all_of(not(unit_can_pick), not(may_still_feed_heater))) {
        return idle_goal;
    }
    if (!picked_sources.has(haul_resource_id)) {
        picked_sources.set(haul_resource_id, self_harvest_pick_source(manager, entity, haul_resource_id, claimed_ids));
    }
    const source = picked_sources.get(haul_resource_id) ?? null;
    if (is_missing(source)) {
        if (haul_is_hot_water) {
            return feed_heater_proposal(manager, entity, claimed_ids, requested_quantity, pick_priority, held_amount);
        }
        return idle_goal;
    }
    if (not(unit_can_pick)) {
        return idle_goal;
    }
    let pick_score = product_goal_score(inner_panic_score, source.dist, pick_priority, requested_quantity, held_amount, distance_weight(entity));
    const source_is_claimed = source_id_is_claimed(claimed_ids, source.id);
    if (source_is_claimed) {
        pick_score = pick_score * claimed_spawner_score_factor;
    }
    return pick_resource_proposal(entity, source, deficit_amount, goal_score(pick_score));
}

export const evaluate_self_harvest: goal_evaluator_type = (manager, entity, _rng, tick) => {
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
    let champion = idle_goal;
    // Which spawners teammates nearby told her they are heading to: the same answer for every want, so it is read once.
    const claimed_ids = heard_claimed_ids(entity, tick);
    // Her place and the claims don't change during one decision, so each resource's nearest source is looked up once.
    const picked_sources = new Map<rts2_resource_id_type, resource_source_type | null>();
    for (const want of self_harvest_wants(entity, harvest_rows(entity, rows))) {
        const proposal = self_harvest_proposal_for_desire(manager, entity, want.resource_ids, want.quantity, want.priority, claimed_ids, picked_sources);
        const proposal_wins = is(proposal.score, "larger_than", champion.score);
        if (proposal_wins) {
            champion = proposal;
        }
    }
    // She also picks what the teammates she can hear are asking for, so she has it to give them,
    // and, as a middleman, the goods she doesn't use that she remembers users asking for.
    for (const want of [...heard_trade_wants(manager, entity), ...middleman_wants(entity)]) {
        const proposal = self_harvest_proposal_for_desire(manager, entity, [want.resource_id], want.quantity, want.priority, claimed_ids, picked_sources);
        const proposal_wins = is(proposal.score, "larger_than", champion.score);
        if (proposal_wins) {
            champion = proposal;
        }
    }
    return champion;
};

// A worker with an identity wants what her needs plan says: what she consumes, and the missing
// ingredients of the crafts behind it, each at the worth of what it makes. Her own "self" rows are
// replaced by that list; rows from the director or the user still count.
function harvest_rows(entity: entity_type, rows: readonly desire_row_type[]): desire_row_type[] {
    const has_identity = not(is_missing(entity, "components.rts2_duty"));
    if (not(has_identity)) {
        return [...rows];
    }
    const kept = rows.filter((row) => not(is(row.source, "equal_to", "self")));
    for (const item of unit_needs_plan(entity).priorities) {
        kept.push({
            beneficiary_id: entity.id,
            resource_ids: [item.resource_id],
            quantity: held_resource_amount(entity, item.resource_id) + item.missing,
            priority: item.priority,
            source: "self",
        });
    }
    return kept;
}

// One want per source and resource list: the rows are steps of one curve.
// The urgency is the loudest step still open, and the trip fills up to her "enough",
// so a worker on a fading curve makes one trip, not one trip per step.
// Ingredients need no extra want: her knobs already count what her recipes use.
function self_harvest_wants(entity: entity_type, rows: readonly desire_row_type[]): desire_row_type[] {
    const wants = new Map<string, desire_row_type>();
    for (const row of rows) {
        const row_is_self = is(row.beneficiary_id, "equal_to", entity.id);
        if (not(row_is_self)) {
            continue;
        }
        const held_amount = held_resource_ids_amount(entity, row.resource_ids);
        const row_is_closed = is(held_amount, "larger_or_equal_than", row.quantity);
        if (row_is_closed) {
            continue;
        }
        const key = row.source + ":" + row.resource_ids.join(",");
        const want = wants.get(key);
        if (want === undefined) {
            wants.set(key, { ...row });
            continue;
        }
        want.quantity = Math.max(want.quantity, row.quantity);
        want.priority = Math.max(want.priority, row.priority);
    }
    return [...wants.values()];
}
