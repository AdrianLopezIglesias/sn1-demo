import type { entity_type } from "../../01_types/entity";
import { sees_entity } from "./rts2_sight";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { goal_meet_type } from "../../01_types/components/goal_component";
import type { mate_deal_type, rts2_sex_type } from "../../01_types/rts2/mate";
import { goal_score, idle_goal_score } from "../../01_types/goal_score";
import {
    mate_adult_cycle,
    mate_deal_lifetime_ticks,
    mate_female_chance,
    mate_hearing_range,
    mate_mother_rest_cycles,
    sex_seed_resource,
} from "../../07_data/identities/mate";
import { spawn_unit } from "../../08_spwaners/spawn_unit";
import { rts2_cycles_lived } from "./rts2_clock";
import { unit_identity } from "./rts2_duty";
import { held_resource_amount } from "./rts2_desire";
import { inherit_generosity, inherit_gratitude, inherit_naiveness, is_sharing, meet_goal_score, partners_can_trade, share_meet_point } from "./rts2_share";
import { inherit_banking, inherit_distance_weight } from "./rts2_banking";
import { inherit_aptitudes, inherit_skills } from "./rts2_skill_genes";
import { innate_skills_for } from "../../07_data/skills/skill_catalog";
import { inherit_body } from "./rts2_body";
import { unit_is_dead } from "../hp/unit_is_dead";
import { distance, get_entity_center } from "../math/geometry";
import { get_property } from "../sn1/get_property";
import { is, is_missing } from "../sn1/is";
import { all_of, any_of } from "../sn1/any_of";
import { not } from "../sn1/not";

// ---------- who can mate ----------

export function sex_of(entity: entity_type | undefined): rts2_sex_type | null {
    return entity?.components.rts2_sex?.sex ?? null;
}

export function is_mating(entity: entity_type): boolean {
    return is(entity.components.mate_state?.mode, "equal_to", "mating");
}

// The seed she spends to have a child: pollen for a male, an ovule for a female.
export function holds_own_seed(entity: entity_type): boolean {
    const sex = sex_of(entity);
    if (sex === null) {
        return false;
    }
    return is(held_resource_amount(entity, sex_seed_resource[sex]), "larger_or_equal_than", 1);
}

// Alive, a worker the player does not drive, with a sex, a bag and a place, and neither sharing nor mating.
function is_normal_mate_worker(entity: entity_type): boolean {
    const has_parts = all_of(
        not(is_missing(entity, "components.mate_state")),
        not(is_missing(entity, "components.rts2_sex")),
        not(is_missing(entity, "components.mana")),
        not(is_missing(entity, "components.location")),
    );
    const is_free = all_of(not(unit_is_dead(entity)), not(is_sharing(entity)), not(is_mating(entity)));
    return all_of(has_parts, is_free, is_missing(entity, "components.controllable"));
}

function is_adult(entity: entity_type, tick: number): boolean {
    const born_tick = entity.components.rts2_lineage?.born_tick ?? 0;
    return is(rts2_cycles_lived(born_tick, tick), "larger_or_equal_than", mate_adult_cycle);
}

// A mother rests a while after each child. Fathers never wait.
function has_rested(entity: entity_type, tick: number): boolean {
    const is_female = is(sex_of(entity), "equal_to", "female");
    const last = entity.components.mate_state?.last_mated_tick ?? null;
    if (not(is_female) || last === null) {
        return true;
    }
    return is(rts2_cycles_lived(last, tick), "larger_or_equal_than", mate_mother_rest_cycles);
}

// Can join a mating round now: normal, adult, rested, and holding at least 1 of her own seed.
export function can_mate(entity: entity_type, tick: number): boolean {
    return all_of(is_normal_mate_worker(entity), is_adult(entity, tick), has_rested(entity, tick), holds_own_seed(entity));
}

function same_team(left: entity_type, right: entity_type): boolean {
    return is(get_property(left, "components.team.id"), "equal_to", get_property(right, "components.team.id"));
}

function distance_between(left: entity_type, right: entity_type): number {
    const left_center = get_entity_center(left);
    const right_center = get_entity_center(right);
    return distance(left_center.x, left_center.y, right_center.x, right_center.y);
}

// ---------- the meet goal ----------

export function mate_meet_goal_for(entity: entity_type): goal_meet_type | null {
    const deal = entity.components.mate_state?.deal;
    if (is_missing(deal)) {
        return null;
    }
    const is_mother = is(deal!.mother_id, "equal_to", entity.id);
    const partner_id = is_mother ? deal!.father_id : deal!.mother_id;
    return {
        type: "meet",
        assigner: "ai",
        status: "progress",
        score: goal_score(meet_goal_score),
        target_id: partner_id,
        x: deal!.meet_x,
        y: deal!.meet_y,
    };
}

// Keeps a mating worker on her meet goal; sets it fresh when anything else replaced it.
export function keep_mate_meet_goal(entity: entity_type): void {
    const goal = mate_meet_goal_for(entity);
    if (is_missing(goal)) {
        return;
    }
    const current = entity.components.goal;
    const already_meeting = all_of(
        is(current?.type, "equal_to", "meet"),
        is(get_property(current, "target_id"), "equal_to", goal!.target_id),
    );
    if (already_meeting) {
        return;
    }
    entity.components.goal = goal!;
    entity.components.path = undefined;
}

export function mate_partner_id(entity: entity_type): number | null {
    const goal = mate_meet_goal_for(entity);
    if (is_missing(goal)) {
        return null;
    }
    return goal!.target_id;
}

// ---------- modes ----------

function enter_mating_mode(entity: entity_type, deal: mate_deal_type): void {
    const state = entity.components.mate_state!;
    state.mode = "mating";
    state.offers = [];
    state.deal = { ...deal };
    keep_mate_meet_goal(entity);
}

function return_to_normal_mode(entity: entity_type | undefined): void {
    if (is_missing(entity)) {
        return;
    }
    const worker = entity as entity_type;
    const state = worker.components.mate_state;
    if (is_missing(state)) {
        return;
    }
    state!.mode = "normal";
    state!.offers = [];
    state!.deal = null;
    const was_meeting = is(worker.components.goal?.type, "equal_to", "meet");
    if (was_meeting) {
        worker.components.goal = { type: "idle", assigner: "ai", status: "progress", score: idle_goal_score };
        worker.components.path = undefined;
    }
}

// ---------- the round ----------

// Both partners switch to mating mode with the same deal and a meet point:
// the one they agreed on (in a room both know), or halfway between them when none is given.
export function accept_mate_offer(mother: entity_type, father: entity_type, tick: number, meet?: { x: number; y: number }): mate_deal_type {
    const mother_center = get_entity_center(mother);
    const father_center = get_entity_center(father);
    const deal: mate_deal_type = {
        mother_id: mother.id,
        father_id: father.id,
        meet_x: meet?.x ?? (mother_center.x + father_center.x) / 2,
        meet_y: meet?.y ?? (mother_center.y + father_center.y) / 2,
        expires_tick: tick + mate_deal_lifetime_ticks,
    };
    enter_mating_mode(mother, deal);
    enter_mating_mode(father, deal);
    return deal;
}

// One round: every male who can mate signals each female on his team in hearing range who can mate.
// Each female then accepts the closest male still free.
export function run_mate_listen_round(manager: entity_manager_definition, tick: number): void {
    const ready = manager.query(["mate_state", "rts2_sex", "mana", "location", "team"]).filter((worker) => can_mate(worker, tick));
    const females = ready.filter((worker) => is(sex_of(worker), "equal_to", "female"));
    const males = ready.filter((worker) => is(sex_of(worker), "equal_to", "male"));
    for (const female of females) {
        female.components.mate_state!.offers = [];
    }
    for (const male of males) {
        for (const female of females) {
            if (not(same_team(male, female))) {
                continue;
            }
            const in_hearing = is(distance_between(male, female), "lower_or_equal_than", mate_hearing_range);
            if (not(in_hearing)) {
                continue;
            }
            // She only hears a male who stands in a room she has explored (or between rooms).
            if (not(sees_entity(manager, female, male))) {
                continue;
            }
            female.components.mate_state!.offers.push({ father_id: male.id });
        }
    }
    for (const female of females) {
        const offers = [...female.components.mate_state!.offers];
        offers.sort((left, right) => distance_between(female, manager.get(left.father_id)!) - distance_between(female, manager.get(right.father_id)!));
        for (const offer of offers) {
            const male = manager.get(offer.father_id);
            if (is_missing(male)) {
                continue;
            }
            if (is_mating(male!)) {
                continue;
            }
            // They agree to meet in a room both of them know (the same rule as sharing); without one, try the next male.
            const meet = share_meet_point(manager, female, male!);
            if (is_missing(meet)) {
                continue;
            }
            accept_mate_offer(female, male!, tick, meet!);
            break;
        }
        female.components.mate_state!.offers = [];
    }
}

// ---------- the meeting ----------

function holds_same_deal(entity: entity_type | undefined, deal: mate_deal_type): boolean {
    if (is_missing(entity)) {
        return false;
    }
    const other = (entity as entity_type).components.mate_state?.deal;
    if (is_missing(other)) {
        return false;
    }
    return all_of(is(other!.mother_id, "equal_to", deal.mother_id), is(other!.father_id, "equal_to", deal.father_id));
}

// Why the deal is cancelled now, or null while it still stands.
export function mate_cancel_reason(manager: entity_manager_definition, mother: entity_type, deal: mate_deal_type, tick: number): string | null {
    const father = manager.get(deal.father_id);
    if (not(holds_same_deal(father, deal))) {
        return "partner_left";
    }
    const someone_died = any_of(unit_is_dead(mother), unit_is_dead(father as entity_type));
    if (someone_died) {
        return "death";
    }
    if (is(tick, "larger_or_equal_than", deal.expires_tick)) {
        return "expired";
    }
    if (not(holds_own_seed(mother))) {
        return "mother_ran_out";
    }
    if (not(holds_own_seed(father as entity_type))) {
        return "father_ran_out";
    }
    return null;
}

function pick_parent(rng: rng_definition, mother: entity_type, father: entity_type): entity_type {
    return rng.generate() < 0.5 ? mother : father;
}

// The couple's child, born next to the mother on her team and base.
// Each gene comes from one parent picked at random, with the usual small chance of a mutation.
// Aptitudes mix both parents instead (inherit_aptitudes), and skills follow inherit_skills.
// Her ancestry follows the mother's line, and she starts with a copy of her mother's trust in each worker.
export function spawn_child(manager: entity_manager_definition, rng: rng_definition, mother: entity_type, father: entity_type, tick: number): entity_type {
    const identity = unit_identity(mother) ?? "civilian";
    const center = get_entity_center(mother);
    const sex: rts2_sex_type = rng.generate() < mate_female_chance ? "female" : "male";
    const traits = [...(pick_parent(rng, mother, father).components.personality?.traits ?? [])];
    const mother_line = mother.components.rts2_lineage;
    const father_line = father.components.rts2_lineage;
    const generation = Math.max(mother_line?.generation ?? 0, father_line?.generation ?? 0) + 1;
    const child = spawn_unit(
        manager,
        rng,
        mother.components.team!.id,
        center.x + rng.generate(-24, 24),
        center.y + rng.generate(-24, 24),
        traits,
        mother.components.team!.unit_id ?? "civilian",
        mother.components.mana_hunt?.base_id ?? undefined,
        mother.components.mana_hunt?.color_rank[0],
        identity,
        {
            sex,
            born_tick: tick,
            parent_id: mother.id,
            father_id: father.id,
            generation,
            ancestor_ids: [mother.id, ...(mother_line?.ancestor_ids ?? [])],
            generosity: inherit_generosity(rng, pick_parent(rng, mother, father)),
            naiveness: inherit_naiveness(rng, pick_parent(rng, mother, father)),
            gratitude: inherit_gratitude(rng, pick_parent(rng, mother, father)),
            banking: inherit_banking(rng, pick_parent(rng, mother, father)),
            distance_weight: inherit_distance_weight(rng, pick_parent(rng, mother, father)),
            books: mother.components.share_state?.books ?? {},
            body: inherit_body(rng, mother, father),
            aptitudes: inherit_aptitudes(rng, mother, father),
            skills: inherit_skills(rng, mother, father, innate_skills_for(identity, sex)),
        },
    );
    remember_child(mother, child.id);
    remember_child(father, child.id);
    return child;
}

// The parent writes the child's id in her lineage, so the child stays listed after it dies.
function remember_child(parent: entity_type, child_id: number): void {
    const line = parent.components.rts2_lineage;
    if (is_missing(line)) {
        return;
    }
    line!.child_ids = [...(line!.child_ids ?? []), child_id];
}

function spend_seed(entity: entity_type): void {
    const sex = sex_of(entity);
    if (sex === null) {
        return;
    }
    const resource_id = sex_seed_resource[sex];
    entity.components.mana![resource_id] = held_resource_amount(entity, resource_id) - 1;
}

// Seen from each mother: cancel a broken deal, or have the child once the partners are close.
// Either way, both go back to normal mode. Each parent spends 1 of their seed for the child.
export function run_mate_meetings(manager: entity_manager_definition, rng: rng_definition, tick: number): void {
    for (const mother of [...manager.query(["mate_state"])]) {
        const deal = mother.components.mate_state?.deal;
        if (is_missing(deal)) {
            continue;
        }
        if (not(is(deal!.mother_id, "equal_to", mother.id))) {
            continue;
        }
        const father = manager.get(deal!.father_id);
        const cancel_reason = mate_cancel_reason(manager, mother, deal!, tick);
        if (not(is_missing(cancel_reason))) {
            const father_shares_this_deal = holds_same_deal(father, deal!);
            return_to_normal_mode(mother);
            if (father_shares_this_deal) {
                return_to_normal_mode(father);
            }
            continue;
        }
        if (not(partners_can_trade(mother, father!))) {
            continue;
        }
        spend_seed(mother);
        spend_seed(father!);
        spawn_child(manager, rng, mother, father!, tick);
        mother.components.mate_state!.last_mated_tick = tick;
        father!.components.mate_state!.last_mated_tick = tick;
        mother.components.mate_state!.children = mother.components.mate_state!.children + 1;
        father!.components.mate_state!.children = father!.components.mate_state!.children + 1;
        return_to_normal_mode(mother);
        return_to_normal_mode(father);
    }
}
