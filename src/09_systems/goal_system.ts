import { type system_type } from "../02_engine/tick_engine";
import { gathering_allows_goal } from "../03_helpers/rts2/rts2_gathering";
import { can_walk_to_goal } from "../03_helpers/rts2/rts2_sight";
import { type entity_manager_definition } from "../02_engine/entity_manager";
import type { rng_definition } from "../02_engine/rng";
import type { entity_type } from "../01_types/entity";
import type { goal_component_type } from "../01_types/components/goal_component";
import type { goal_evaluator_type } from "../01_types/goal_evaluator";
import type { goal_score_type } from "../01_types/goal_score";
import { goal_score, idle_goal_score } from "../01_types/goal_score";
import { get_property } from "../03_helpers/sn1/get_property";
import { all_of } from "../03_helpers/sn1/any_of";
import { is_array, is_missing } from "../03_helpers/sn1/is";
import { not } from "../03_helpers/sn1/not";
import { is } from "../03_helpers/sn1/is";
import { cargo_lists_carry_the_same_resources } from "../03_helpers/rts2/rts2_resource_harvest";
import { unit_job } from "../03_helpers/rts2/rts2_duty";
import { unit_is_dead } from "../03_helpers/hp/unit_is_dead";
import { refresh_rts2_spatial_cache } from "../03_helpers/rts2/rts2_spatial_cache";
import { evaluator_registry, rts2_inner_resolvers, rts2_job_resolver_packs, rts2_job_resolvers } from "./evaluators/evaluator_registry";
import { firm_market_is_running } from "../03_helpers/rts2/rts2_economy";
import { rts2_inner_resolver_ids } from "../01_types/rts2/rts2_inner";
import { rts2_job_resolver_ids } from "../01_types/rts2/rts2_resolver";
import { is_sharing, leave_share_deal, meet_goal_for } from "../03_helpers/rts2/rts2_share";
import { is_mating, keep_mate_meet_goal } from "../03_helpers/rts2/rts2_mate";
import { goal_commitment_bump, goal_commitment_decay } from "../07_data/identities/goal_commitment";
import { is_player_steered } from "../03_helpers/first_person/first_person";

type goal_proposal_type = {
    score: goal_score_type;
    goal: goal_component_type;
};

// Her commitment one round later: the part above 1 shrinks by the decay, and it never drops below 1.
function decayed_commitment(commitment: number | undefined): number {
    const current = commitment ?? 1;
    const extra = Math.max(0, current - 1);
    return 1 + extra * (1 - goal_commitment_decay);
}

// Same goal means same kind and same destination. For picks and drops, the same resources too, whatever the amounts:
// her pick shrinks as she fills her bag, and that is still the trip she committed to.
function goals_are_the_same(left: goal_component_type, right: goal_component_type): boolean {
    const type_is_the_same = is(left.type, "equal_to", right.type);
    if (not(type_is_the_same)) {
        return false;
    }
    if (left.type === "pickMana" && right.type === "pickMana") {
        const same_target = is(left.target_id, "equal_to", right.target_id);
        const same_cargo = cargo_lists_carry_the_same_resources(left.cargo, right.cargo);
        return all_of(same_target, same_cargo);
    }
    if (left.type === "dropMana" && right.type === "dropMana") {
        const same_target = is(left.target_id, "equal_to", right.target_id);
        const same_cargo = cargo_lists_carry_the_same_resources(left.cargo, right.cargo);
        return all_of(same_target, same_cargo);
    }
    if (left.type === "hold" && right.type === "hold") {
        const same_x = is(left.x, "equal_to", right.x);
        const same_y = is(left.y, "equal_to", right.y);
        return all_of(same_x, same_y);
    }
    const left_has_target = "target_id" in left;
    const right_has_target = "target_id" in right;
    if (not(left_has_target)) {
        return true;
    }
    if (not(right_has_target)) {
        return false;
    }
    return is(left.target_id, "equal_to", right.target_id);
}

function evaluators_for(unit: entity_type): goal_evaluator_type[] {
    const brain_id = get_property(unit, "components.brain.id", "standard");
    const brain_key = String(brain_id);
    const registry_pack = evaluator_registry[brain_key];
    let evaluators = registry_pack;
    if (is_missing(evaluators)) {
        evaluators = evaluator_registry["standard"];
    }
    const brain_is_rts2 = is(brain_key, "equal_to", "rts2");
    if (not(brain_is_rts2)) {
        return evaluators;
    }
    const job_pack: goal_evaluator_type[] = [];
    const job = unit_job(unit);
    if (is_missing(job) === false) {
        const resolver_ids = rts2_job_resolver_packs[job.kind];
        if (is_missing(resolver_ids) === false) {
            let listed_ids = resolver_ids;
            const firm_is_on = firm_market_is_running();
            const job_is_inventory = is(job.kind, "equal_to", "basic_inventory_management");
            const swap_to_firm_merchant = all_of(firm_is_on, job_is_inventory);
            if (swap_to_firm_merchant) {
                listed_ids = [rts2_job_resolver_ids.firm_merchant];
            }
            for (const id of listed_ids) {
                const resolver = rts2_job_resolvers[id];
                if (is_missing(resolver)) {
                    continue;
                }
                job_pack.push(resolver);
            }
        }
    }
    const inner_pack: goal_evaluator_type[] = [];
    const inner_ids = get_property(unit, "components.rts2_inner.resolvers", []);
    if (is_array(inner_ids)) {
        for (const id of inner_ids) {
            const firm_is_on = firm_market_is_running();
            const is_stock_drop = is(id, "equal_to", rts2_inner_resolver_ids.stock_drop_on_base);
            const skip_stock_drop = all_of(firm_is_on, is_stock_drop);
            if (skip_stock_drop) {
                continue;
            }
            const inner = rts2_inner_resolvers[id as keyof typeof rts2_inner_resolvers];
            if (is_missing(inner)) {
                continue;
            }
            inner_pack.push(inner);
        }
    }
    return [...inner_pack, ...job_pack];
}


// Standing idle is worth 0, whoever set it, so any goal with a score above 0 beats it.
function keep_idle_at_zero(goal: { type: string; score: goal_score_type }): void {
    const goal_is_idle = is(goal.type, "equal_to", "idle");
    if (goal_is_idle) {
        goal.score = idle_goal_score;
    }
}

export class goal_system_definition implements system_type {
    // With slices above 1, each run only weighs the units in one slice (by id), so the work is spread over
    // several small runs instead of one big lump. Every unit is still weighed once per full round of slices.
    // An idle unit is weighed on every run: she picks her next goal as soon as the last one ends.
    private slice = 0;

    constructor(private readonly slices: number = 1) {}

    update(manager: entity_manager_definition, rng: rng_definition, tick: number): void {
        const units = manager.query(["goal"]);
        const slice = this.slice;
        this.slice = (this.slice + 1) % this.slices;
        const has_rts2_dock = manager.query(["rts2_dock"]).length > 0;
        // Refreshed once per round; the director refreshes it too, every 45 ticks.
        if (all_of(has_rts2_dock, is(slice, "equal_to", 0))) {
            refresh_rts2_spatial_cache(manager);
        }

        for (const unit of units) {
            const in_this_slice = is(unit.id % this.slices, "equal_to", slice);
            const is_idle = is(unit.components.goal?.type, "equal_to", "idle");
            if (all_of(not(in_this_slice), not(is_idle))) {
                continue;
            }
            const unit_has_died = unit_is_dead(unit);
            if (unit_has_died) {
                continue;
            }
            // The player is inside her: she picks no goal of her own.
            if (is_player_steered(unit)) {
                continue;
            }
            const current_goal = unit.components.goal;
            if (is_missing(current_goal)) {
                continue;
            }
            const assigner = get_property(unit, "components.goal.assigner");
            const status = get_property(unit, "components.goal.status");
            const user_goal_in_progress = all_of(is(assigner, "equal_to", "user"), is(status, "equal_to", "progress"));
            if (user_goal_in_progress) {
                continue;
            }
            // In mating mode she only walks to meet her partner: no other goal is weighed.
            if (is_mating(unit)) {
                keep_mate_meet_goal(unit);
                continue;
            }
            const user_goal_ended = is(assigner, "equal_to", "user");
            if (user_goal_ended) {
                current_goal.assigner = "ai";
                current_goal.type = "idle";
                current_goal.score = idle_goal_score;
            }

            // In sharing mode her meeting is one more goal on the scoreboard, and it must keep winning.
            const sharing = is_sharing(unit);
            const evaluators = evaluators_for(unit);
            const no_evaluators = evaluators.length === 0;
            if (all_of(no_evaluators, not(sharing))) {
                const current_is_idle = is(current_goal.type, "equal_to", "idle");
                if (not(current_is_idle)) {
                    unit.components.goal = {
                        type: "idle",
                        assigner: "ai",
                        status: "progress",
                        score: idle_goal_score,
                    };
                    unit.components.path = undefined;
                }
                continue;
            }

            // Her current goal's fresh score counts this many times over; a rival must beat that to pull her away.
            const commitment = decayed_commitment(current_goal.commitment);
            keep_idle_at_zero(current_goal);

            const fresh_proposals: goal_proposal_type[] = [];
            for (const evaluate of evaluators) {
                fresh_proposals.push(evaluate(manager, unit, rng, tick));
            }
            if (sharing) {
                const meet_goal = meet_goal_for(unit);
                if (not(is_missing(meet_goal))) {
                    fresh_proposals.push({ score: meet_goal!.score, goal: meet_goal! });
                }
            }

            const proposals: goal_proposal_type[] = [];
            for (const result of fresh_proposals) {
                // A goal she cannot walk to (in a room she does not know) is not on the scoreboard; the next best wins.
                if (not(can_walk_to_goal(manager, unit, result.goal))) {
                    continue;
                }
                // During a gathering she only takes goals inside the room of the base she gathers at.
                if (not(gathering_allows_goal(manager, unit, result.goal, tick))) {
                    continue;
                }
                keep_idle_at_zero(result.goal);
                const proposes_idle = is(result.goal.type, "equal_to", "idle");
                if (proposes_idle) {
                    result.score = idle_goal_score;
                }
                const proposed_current = goals_are_the_same(result.goal, current_goal);
                if (proposed_current) {
                    result.score = goal_score(result.score * commitment);
                }
                proposals.push(result);
            }

            let best_candidates: goal_proposal_type[] = [];
            let max_score = -1;
            for (const proposal of proposals) {
                const is_new_best = proposal.score > max_score;
                if (is_new_best) {
                    max_score = proposal.score;
                    best_candidates = [proposal];
                }
                const is_tied_best = all_of(is(proposal.score, "equal_to", max_score), not(is_new_best));
                if (is_tied_best) {
                    best_candidates.push(proposal);
                }
            }
            const no_candidates = best_candidates.length === 0;
            if (no_candidates) {
                continue;
            }
            const random_index = rng.generate_int(0, best_candidates.length - 1);
            const winner = best_candidates[random_index];
            const winner_is_current = goals_are_the_same(winner.goal, current_goal);
            if (winner_is_current) {
                winner.goal.score = winner.score;
                winner.goal.commitment = commitment;
            }
            if (not(winner_is_current)) {
                winner.goal.score = goal_score(winner.score * goal_commitment_bump);
                winner.goal.commitment = goal_commitment_bump;
                unit.components.path = undefined;
            }
            // Another goal beat her meeting: she walks away from the deal, and her partner is let go too.
            const left_the_meeting = all_of(sharing, not(is(winner.goal.type, "equal_to", "meet")));
            if (left_the_meeting) {
                leave_share_deal(manager, unit);
            }
            unit.components.goal = winner.goal;
        }
    }
}
