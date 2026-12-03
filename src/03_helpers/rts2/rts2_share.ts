import type { share_book_type } from "../../01_types/components/share_state_component";
import type { entity_type } from "../../01_types/entity";
import { has_sight, hears_share_signal, known_room_ids, knows_room } from "./rts2_sight";
import { rts2_has_rooms, rts2_room } from "./rts2_room_lookup";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { rng_definition } from "../../02_engine/rng";
import type { share_deal_type, share_ledger_line_type, share_offer_type, share_wish_type } from "../../01_types/rts2/share";
import type { goal_meet_type } from "../../01_types/components/goal_component";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { goal_score, idle_goal_score } from "../../01_types/goal_score";
import {
    share_deal_lifetime_ticks,
    share_starting_trust,
    share_listen_every_ticks,
    share_meet_range,
    share_ledger_max_lines,
    share_batch_max_units,
    share_market_weight,
    share_middleman_request_share,
    share_middleman_sell_share,
    share_ask_memory_hours,
    share_no_return_hours,
    share_middleman_stack,
    share_credit_first_volume,
    share_trade_gap,
    share_credit_start,
    share_credit_volume_growth,
    share_got_worth_share,
} from "../../07_data/identities/share";
import {
    founder_generosity_range,
    founder_gratitude_range,
    founder_naiveness_range,
    generosity_limits,
    genetics_inherit_chance,
    gratitude_limits,
    naiveness_limits,
} from "../../07_data/identities/genetics";
import { rts2_hours_to_ticks } from "./rts2_clock";
import type { desire_knob_type } from "../../01_types/rts2/desire_knob";
import { nudge_value } from "./rts2_mutation";
import { held_resource_amount } from "./rts2_desire";
import { craft_claimed_amount, crafter_skill_ids, unit_needs_plan } from "./rts2_crafter";
import { highest_heard_price, mark_heard_changed, market_price, median_heard_price } from "./rts2_heard_price";
import { get_rts2_skill } from "../../07_data/skills/skill_catalog";
import { share_urgency } from "./rts2_share_score";
import { desire_knob_hunger } from "./rts2_desire_knobs";
import { craft_trade_multiplier, ingredient_unit_shares } from "./rts2_need_floor";
import { count_trade_in, count_trade_out } from "./rts2_trade_stats";
import { unit_is_dead } from "../hp/unit_is_dead";
import { distance, get_entity_center } from "../math/geometry";
import { section_id_at_world } from "./rts2_region_lookup";
import { can_use, needs_for_work, trade_priority_factor } from "./rts2_trade_usefulness";
import { rts2_room_path } from "./rts2_spatial_cache";
import { chamber_rects_for_section } from "./rts2_room_mana";
import { get_property } from "../sn1/get_property";
import { is, is_missing, is_number } from "../sn1/is";
import { all_of, any_of } from "../sn1/any_of";
import { not } from "../sn1/not";
import { desire_basic_score, product_goal_score } from "../ai/product_goal_score";
import { goal_commitment_bump } from "../../07_data/identities/goal_commitment";
import { basket_worth } from "./rts2_share_basket";

export const missing_share_generosity = 1;
export const meet_goal_score = 100;

export function round_to_hundredths(value: number): number {
    return Math.round(value * 100) / 100;
}

// ---------- generosity, the gene ----------

export function share_generosity(entity: entity_type): number {
    const stored = get_property(entity, "components.share_generosity.value", missing_share_generosity);
    if (not(is_number(stored))) {
        return missing_share_generosity;
    }
    return Number(stored);
}

export function roll_founder_generosity(rng: rng_definition): number {
    return round_to_hundredths(rng.generate(founder_generosity_range.min, founder_generosity_range.max));
}

// A child keeps the parent's generosity with the inherit chance.
// Otherwise it takes a small step up or down, never above 1 or below 0.
export function inherit_generosity(rng: rng_definition, parent: entity_type, inherit_chance: number = genetics_inherit_chance): number {
    const keeps_parent = is(rng.generate(), "lower_than", inherit_chance);
    if (keeps_parent) {
        return share_generosity(parent);
    }
    const nudged = nudge_value(rng, share_generosity(parent), founder_generosity_range);
    return round_to_hundredths(Math.min(generosity_limits.max, Math.max(generosity_limits.min, nudged)));
}

// ---------- naiveness and gratitude, the genes ----------

// A gene a child keeps from the parent with the inherit chance, or takes a small step from, kept inside its limits.
function inherit_gene(rng: rng_definition, value: number, range: { min: number; max: number }, limits: { min: number; max: number }, inherit_chance: number): number {
    if (is(rng.generate(), "lower_than", inherit_chance)) {
        return value;
    }
    return round_to_hundredths(Math.min(limits.max, Math.max(limits.min, nudge_value(rng, value, range))));
}

// Her naiveness: the trust she starts with in a stranger, in worth.
export function share_naiveness(entity: entity_type): number {
    return entity.components.share_state?.starting_trust ?? share_starting_trust;
}

export function roll_founder_naiveness(rng: rng_definition): number {
    return round_to_hundredths(rng.generate(founder_naiveness_range.min, founder_naiveness_range.max));
}

export function inherit_naiveness(rng: rng_definition, parent: entity_type, inherit_chance: number = genetics_inherit_chance): number {
    return inherit_gene(rng, share_naiveness(parent), founder_naiveness_range, naiveness_limits, inherit_chance);
}

// Her gratitude: the extra share of trust she adds on what she receives.
export function share_gratitude(entity: entity_type): number {
    return entity.components.share_state?.gratitude ?? 0;
}

export function roll_founder_gratitude(rng: rng_definition): number {
    return round_to_hundredths(rng.generate(founder_gratitude_range.min, founder_gratitude_range.max));
}

export function inherit_gratitude(rng: rng_definition, parent: entity_type, inherit_chance: number = genetics_inherit_chance): number {
    return inherit_gene(rng, share_gratitude(parent), founder_gratitude_range, gratitude_limits, inherit_chance);
}

// ---------- urgency ----------

// Her knob for one resource, or null when she has none.
function knob_for(entity: entity_type, resource_id: rts2_resource_id_type): desire_knob_type | null {
    const knobs = entity.components.desire_knobs?.knobs ?? [];
    return knobs.find((knob) => is(knob.resource_id, "equal_to", resource_id)) ?? null;
}

// How badly the worker wants one more unit while she holds `held`, as sharing sees it. Zero when she has no knob for it.
// The curve itself lives in share_urgency (rts2_share_score.ts). A good she cannot use counts at its trade factor.
export function resource_urgency(entity: entity_type, resource_id: rts2_resource_id_type, held: number): number {
    const knob = knob_for(entity, resource_id);
    if (knob === null) {
        return 0;
    }
    return share_urgency(knob.importance, knob.too_little, knob.enough, held) * trade_priority_factor(entity, resource_id);
}

// How badly she wants her next unit.
export function wish_urgency(entity: entity_type, resource_id: rts2_resource_id_type): number {
    return resource_urgency(entity, resource_id, held_resource_amount(entity, resource_id));
}

// How badly she would miss the unit she gives away: her urgency once it is gone.
export function giving_urgency(entity: entity_type, resource_id: rts2_resource_id_type): number {
    const held = held_resource_amount(entity, resource_id);
    return resource_urgency(entity, resource_id, held - 1);
}

// Her full list of wishes: every good she would ask for, most urgent first, each at her request price (see request_price).
// That is the price the workers who hear her remember.
export function wishlist_for(entity: entity_type): share_wish_type[] {
    const wishes: share_wish_type[] = [];
    const knobs = entity.components.desire_knobs?.knobs ?? [];
    for (const knob of knobs) {
        const urgency = request_price(entity, knob.resource_id, held_resource_amount(entity, knob.resource_id));
        const is_needed = is(urgency, "larger_than", 0);
        if (not(is_needed)) {
            continue;
        }
        wishes.push({ resource_id: knob.resource_id, quantity: 1, urgency });
    }
    wishes.sort((left, right) => right.urgency - left.urgency);
    return wishes;
}

// ---------- prices ----------

// Her own price for one more unit while she holds `held`: the priority her knob gives it,
// times how much more a crafted good is worth once failed attempts count (craft_trade_multiplier).
// Only for a good she uses (she consumes it, or it goes into something she consumes); any other good has no price of her own: 0.
export function own_price(entity: entity_type, resource_id: rts2_resource_id_type, held: number): number {
    const knob = knob_for(entity, resource_id);
    if (knob === null || !can_use(entity, resource_id)) {
        return 0;
    }
    return desire_knob_hunger(knob, held) * craft_trade_multiplier(resource_id);
}

// The goods her recipes make that she doesn't use: her little businesses.
function business_output_ids(entity: entity_type): Set<string> {
    const outputs = new Set<string>();
    for (const skill_id of crafter_skill_ids(entity)) {
        const output_id = get_rts2_skill(skill_id)?.recipe.output.resource_id;
        if (output_id !== undefined && !can_use(entity, output_id)) outputs.add(output_id);
    }
    return outputs;
}

// True when one of her recipes makes the good.
function makes(entity: entity_type, resource_id: rts2_resource_id_type): boolean {
    for (const skill_id of crafter_skill_ids(entity)) {
        if (get_rts2_skill(skill_id)?.recipe.output.resource_id === resource_id) return true;
    }
    return false;
}

// True when the good goes into one of her recipes.
function feeds_recipe(entity: entity_type, resource_id: rts2_resource_id_type): boolean {
    for (const skill_id of crafter_skill_ids(entity)) {
        if (get_rts2_skill(skill_id)?.recipe.inputs[resource_id] !== undefined) return true;
    }
    return false;
}

// What an ingredient of her recipes is worth to her for work: what her needs plan wants it at,
// and never less than its share of what she has heard the good it makes is worth.
function ingredient_worth_for_work(entity: entity_type, resource_id: rts2_resource_id_type): number {
    return Math.max(business_want(entity, resource_id), business_ingredient_worth(entity, resource_id));
}

// What she asks for one more unit while she holds `held`.
// A good she uses: her own price, or, for an ingredient of one of her recipes, what her needs plan wants it at when that is higher
// (so a maker buys what her businesses need). A good she makes is asked for at her own price only: she makes it.
// A good she doesn't use, the higher of:
//   for an ingredient of one of her businesses, what her needs plan says it is worth (its share of what she has heard the business's good is worth);
//   as a middleman, share_middleman_request_share of what she has heard it is worth, while she holds fewer than share_middleman_stack.
// A business's own good is never asked for: she makes it. With nothing heard and no business, she doesn't ask: 0.
export function request_price(entity: entity_type, resource_id: rts2_resource_id_type, held: number): number {
    if (can_use(entity, resource_id)) {
        const own = own_price(entity, resource_id, held);
        if (makes(entity, resource_id) || !feeds_recipe(entity, resource_id)) return own;
        return Math.max(own, business_want(entity, resource_id));
    }
    const heard = market_price(entity, resource_id);
    const middleman = heard !== null && held < share_middleman_stack ? heard * share_middleman_request_share : 0;
    if (business_output_ids(entity).has(resource_id)) {
        return 0;
    }
    return Math.max(middleman, business_want(entity, resource_id));
}

// What one unit she holds is worth to her, to keep, while she holds `held`.
// A good she uses: the highest of her own price, her selling price when she makes it (a maker is a seller too),
// and, for an ingredient of one of her recipes, what her businesses make it worth (see ingredient_worth_for_work).
// An ingredient of one of her businesses: what her needs plan still wants it at, and never less than its share of what the business's good is heard to be worth.
// Any other good: share_middleman_sell_share of what she has heard it is worth, 0 when she has heard nothing.
// This is what the bounce guard compares: a unit only moves to someone who asks more than the holder keeps it at.
export function keep_price(entity: entity_type, resource_id: rts2_resource_id_type, held: number): number {
    if (can_use(entity, resource_id)) {
        const own = own_price(entity, resource_id, held);
        const selling = makes(entity, resource_id) ? (market_price(entity, resource_id) ?? 0) * share_middleman_sell_share : 0;
        const for_work = feeds_recipe(entity, resource_id) ? ingredient_worth_for_work(entity, resource_id) : 0;
        return Math.max(own, selling, for_work);
    }
    if (needs_for_work(entity, resource_id)) {
        return Math.max(business_want(entity, resource_id), business_ingredient_worth(entity, resource_id));
    }
    return (market_price(entity, resource_id) ?? 0) * share_middleman_sell_share;
}

// What her needs plan wants one more unit of a good at, for her businesses, in trade terms. 0 when her plan doesn't want it.
function business_want(entity: entity_type, resource_id: rts2_resource_id_type): number {
    const planned = unit_needs_plan(entity).priorities.find((item) => item.resource_id === resource_id);
    return planned === undefined ? 0 : planned.priority * craft_trade_multiplier(resource_id);
}

// What one unit of an ingredient of her businesses is worth to her even when her stock is full:
// its share of what she has heard the business's good is worth (the same 70% split her plan uses), the best over her businesses.
// A good she also consumes counts too: a maker is a seller as well.
// So a heater with her hot water stock full still keeps water and heat at their worth, not at 0.
function business_ingredient_worth(entity: entity_type, resource_id: rts2_resource_id_type): number {
    let best = 0;
    for (const skill_id of crafter_skill_ids(entity)) {
        const skill = get_rts2_skill(skill_id);
        if (skill === undefined || skill.recipe.inputs[resource_id] === undefined) continue;
        const output_id = skill.recipe.output.resource_id;
        const heard = market_price(entity, output_id);
        if (heard === null) continue;
        const share = ingredient_unit_shares(skill).get(resource_id) ?? 0;
        best = Math.max(best, (heard / craft_trade_multiplier(output_id)) * share * craft_trade_multiplier(resource_id));
    }
    return best;
}

// She remembers what each worker she hears is asking for, at what price, and when.
export function hear_asks(listener: entity_type, asker: entity_type, tick: number): void {
    const state = listener.components.share_state;
    if (is_missing(state)) {
        return;
    }
    const heard = state!.heard ?? {};
    for (const wish of asker.components.share_state?.wishes ?? []) {
        const by_asker = heard[wish.resource_id] ?? {};
        by_asker[asker.id] = { price: wish.urgency, tick, user: needs_for_work(asker, wish.resource_id) };
        heard[wish.resource_id] = by_asker;
    }
    state!.heard = heard;
    mark_heard_changed(listener);
}

// What one unit is worth to her while she holds `held`, as the books count it.
// A good she uses: her own price mixed with what she has heard, by the market's weight (her own price alone when she has heard nothing).
// A good she doesn't use: share_middleman_sell_share of what she has heard it is worth.
export function share_price(entity: entity_type, resource_id: rts2_resource_id_type, held: number, _tick: number = 0): number {
    const market = market_price(entity, resource_id);
    if (!can_use(entity, resource_id)) {
        return (market ?? 0) * share_middleman_sell_share;
    }
    const own = own_price(entity, resource_id, held);
    if (market === null) {
        return own;
    }
    return own * (1 - share_market_weight) + market * share_market_weight;
}

// What giving one unit away costs her in her books, between two prices her generosity (0 to 1) picks from:
// at 1, what she keeps that unit at once it is gone (keep_price), her own worth for it;
// at 0, the highest ask she has heard for it from a worker who needs it (her own worth when she has heard none).
// In between, a straight mix. Each side keeps her own price.
export function giving_cost(entity: entity_type, resource_id: rts2_resource_id_type, _tick: number): number {
    const own = keep_price(entity, resource_id, held_resource_amount(entity, resource_id) - 1);
    const highest = highest_heard_price(entity, resource_id) ?? own;
    const generosity = Math.min(1, Math.max(0, share_generosity(entity)));
    return own * generosity + highest * (1 - generosity);
}

// What receiving one unit is worth to her in her books: what she asks for it (request_price),
// the same "her" price the trade ledger shows on a got line.
export function receiving_worth(entity: entity_type, resource_id: rts2_resource_id_type, _tick: number): number {
    return request_price(entity, resource_id, held_resource_amount(entity, resource_id));
}

// ---------- modes ----------

export function is_sharing(entity: entity_type): boolean {
    return is(entity.components.share_state?.mode, "equal_to", "sharing");
}

// Read here directly rather than from rts2_mate, which imports this module.
function is_mating_now(entity: entity_type): boolean {
    return is(entity.components.mate_state?.mode, "equal_to", "mating");
}

// Can take part in a round: has a share state, a bag and a place, is alive, in normal mode and not mating.
function is_normal_share_worker(entity: entity_type): boolean {
    const has_parts = all_of(
        not(is_missing(entity, "components.share_state")),
        not(is_missing(entity, "components.mana")),
        not(is_missing(entity, "components.location")),
    );
    return all_of(has_parts, not(unit_is_dead(entity)), not(is_sharing(entity)), not(is_mating_now(entity)));
}

function same_team(left: entity_type, right: entity_type): boolean {
    return is(get_property(left, "components.team.id"), "equal_to", get_property(right, "components.team.id"));
}

function distance_between(left: entity_type, right: entity_type): number {
    const left_center = get_entity_center(left);
    const right_center = get_entity_center(right);
    return distance(left_center.x, left_center.y, right_center.x, right_center.y);
}

// ---------- trust ----------

// Her books with one worker: what she gave him and what she got from him, in worth. Zeros when they never traded.
export function book_with(entity: entity_type, other_id: number): share_book_type {
    return entity.components.share_state?.books?.[other_id] ?? { gave: 0, got: 0 };
}

// Her bottom line with one worker: what she got from him minus what she gave him. Below 0, he owes her.
export function bottom_line_with(entity: entity_type, other_id: number): number {
    const book = book_with(entity, other_id);
    return book.got - book.gave;
}

// How many credit steps a pair has earned from everything they traded, both ways:
// 0 below share_credit_first_volume, then one more each time the volume grows share_credit_volume_growth-fold (log10).
export function score_credit_level(volume: number): number {
    if (volume < share_credit_first_volume) return 0;
    return Math.floor(Math.log(volume / share_credit_first_volume) / Math.log(share_credit_volume_growth) + 1e-9) + 1;
}

// The credit those steps give: share_credit_start, doubled for each step (pow2). 4, 8, 16, 32...
export function credit_level(score_level: number): number {
    return share_credit_start * 2 ** score_level;
}

// Her trust in one worker: how far below 0 she lets her bottom line with him go.
// Her naiveness, plus her credit with him from everything the two traded, both ways.
export function trust_in(entity: entity_type, other_id: number): number {
    const naiveness = entity.components.share_state?.starting_trust ?? share_starting_trust;
    const book = book_with(entity, other_id);
    return naiveness + credit_level(score_credit_level(book.gave + book.got));
}

// True when she can give this worker something that costs her `cost` and keep her bottom line at or above -trust.
export function trust_covers(entity: entity_type, other_id: number, cost: number): boolean {
    return bottom_line_with(entity, other_id) - cost >= -trust_in(entity, other_id);
}

// Writes one handover in her books with that worker.
export function write_in_books(entity: entity_type, other_id: number, side: "gave" | "got", worth: number): void {
    const state = entity.components.share_state;
    if (is_missing(state)) {
        return;
    }
    const book = { ...book_with(entity, other_id) };
    book[side] = round_to_hundredths(book[side] + worth);
    state!.books = { ...(state!.books ?? {}), [other_id]: book };
}

// ---------- offers ----------

// The listener reads the asker's wishlist, most urgent first, and offers the first unit she will give:
// she holds one she has not set aside for a craft, the asker needs it more than she does by their own prices
// (so a unit never bounces straight back), and after giving it her bottom line with the asker stays within her trust.
export function offer_for(listener: entity_type, requester: entity_type, tick: number): share_offer_type | null {
    const wishes = requester.components.share_state?.wishes ?? [];
    for (const wish of wishes) {
        // Units held for one of her own crafts on this run are not up for sharing.
        const spare = held_resource_amount(listener, wish.resource_id) - craft_claimed_amount(listener, wish.resource_id);
        if (spare < 1) {
            continue;
        }
        // A unit moves only to an ask that clears her price (see ask_is_enough). Her trust credit then limits how much she gives.
        // A good she doesn't need goes to any ask at or above the market price she has heard, a middleman's too:
        // a harvester who has heard no user gives it to a middleman, who passes it on to a user at the user's price.
        // Two middlemen never pass it back and forth: a middleman's ask is below the users' asks she has heard, and never counts in them.
        // What it costs her books is between her keep price and the highest ask she has heard, by her generosity (see giving_cost).
        const his_ask = request_price(requester, wish.resource_id, held_resource_amount(requester, wish.resource_id));
        if (!ask_is_enough(listener, wish.resource_id, his_ask, held_resource_amount(listener, wish.resource_id))) {
            continue;
        }
        // She never hands a good straight back to the worker who gave it to her (within share_no_return_hours).
        if (got_lately_from(listener, requester.id, wish.resource_id, tick)) {
            continue;
        }
        const cost = giving_cost(listener, wish.resource_id, tick);
        if (!trust_covers(listener, requester.id, cost)) {
            continue;
        }
        return { giver_id: listener.id, resource_id: wish.resource_id, urgency: wish.urgency };
    }
    return null;
}

// True when she has an inner price for the good: she consumes it, crafts with it, or makes it (one of her businesses).
export function has_inner_price(entity: entity_type, resource_id: rts2_resource_id_type | string): boolean {
    return needs_for_work(entity, resource_id) || business_output_ids(entity).has(resource_id);
}

// True when an ask for one of the `held` units she holds clears her price, so she gives it (trust permitting):
// for a good she has an inner price for, at least share_trade_gap times what she keeps the unit at;
// for any other good, at or above the market price she has heard: the middle of the asks heard (any ask above 0 when she has heard none).
// At, not only above: when she has heard a single worker, his own ask is the market price, and it must clear.
export function ask_is_enough(holder: entity_type, resource_id: rts2_resource_id_type, ask: number, held: number): boolean {
    if (!(ask > 0)) return false;
    if (has_inner_price(holder, resource_id)) return ask >= keep_price(holder, resource_id, held - 1) * share_trade_gap;
    const median = median_heard_price(holder, resource_id);
    return median === null || ask >= median;
}

// True when she received this good from that worker within the last share_no_return_hours.
export function got_lately_from(entity: entity_type, partner_id: number, resource_id: string, tick: number): boolean {
    const since = tick - rts2_hours_to_ticks(share_no_return_hours);
    const ledger = entity.components.share_state?.ledger ?? [];
    for (let index = ledger.length - 1; index >= 0; index--) {
        const line = ledger[index]!;
        if (line.tick < since) return false;
        if (line.side === "in" && line.partner_id === partner_id && line.resource_id === resource_id) return true;
    }
    return false;
}

// Every normal listener sends an offer to each normal teammate she hears and can help.
// She hears every teammate in her room, and a teammate within share_hearing_range when both know each other's room (hears_share_signal).
export function send_share_offers(manager: entity_manager_definition, workers: readonly entity_type[], tick: number = 0): void {
    for (const listener of workers) {
        for (const requester of workers) {
            const is_self = is(listener.id, "equal_to", requester.id);
            if (is_self) {
                continue;
            }
            if (not(same_team(listener, requester))) {
                continue;
            }
            if (not(hears_share_signal(manager, listener, requester))) {
                continue;
            }
            // She hears what the asker is asking for, and at what price, whether or not she can help.
            hear_asks(listener, requester, tick);
            const offer = offer_for(listener, requester, tick);
            if (is_missing(offer)) {
                continue;
            }
            requester.components.share_state!.offers.push(offer!);
        }
    }
}

// ---------- deals ----------

// What walking to a meet point is worth to her, on the same scoreboard as her other goals:
// like a trip to a spawner at that distance, with the asker's urgency as its priority.
// Both partners weigh it the same way, each from where she stands.
export function share_meet_score(entity: entity_type, meet: { x: number; y: number }, urgency: number): number {
    const center = get_entity_center(entity);
    const dist = distance(center.x, center.y, meet.x, meet.y);
    return product_goal_score(desire_basic_score, dist, urgency, 0, 0);
}

// She takes a deal only when its meeting, bumped like any goal she just picked, beats her current goal's score.
// Idle is worth 0, so an idle worker always takes it.
function meeting_beats_current_goal(entity: entity_type, meet: { x: number; y: number }, urgency: number): boolean {
    const bumped = share_meet_score(entity, meet, urgency) * goal_commitment_bump;
    const current_score = entity.components.goal?.score ?? 0;
    return is(bumped, "larger_than", current_score);
}

// The meet goal for her deal: walk to the meet point, aimed at her partner. Its score is fresh, without any bump.
export function meet_goal_for(entity: entity_type): goal_meet_type | null {
    const deal = entity.components.share_state?.deal;
    if (is_missing(deal)) {
        return null;
    }
    const is_giver = is(deal!.giver_id, "equal_to", entity.id);
    const partner_id = is_giver ? deal!.receiver_id : deal!.giver_id;
    return {
        type: "meet",
        assigner: "ai",
        status: "progress",
        score: goal_score(share_meet_score(entity, { x: deal!.meet_x, y: deal!.meet_y }, deal!.urgency)),
        target_id: partner_id,
        x: deal!.meet_x,
        y: deal!.meet_y,
    };
}

// The partner on the other side of her deal, or null.
export function share_partner_id(entity: entity_type): number | null {
    const goal = meet_goal_for(entity);
    if (is_missing(goal)) {
        return null;
    }
    return goal!.target_id;
}

// She takes the deal: the meeting becomes her goal with the fresh-goal bump, like any goal she just picked.
function enter_sharing_mode(entity: entity_type, deal: share_deal_type): void {
    const state = entity.components.share_state!;
    state.mode = "sharing";
    state.offers = [];
    state.deal = { ...deal };
    const goal = meet_goal_for(entity)!;
    goal.score = goal_score(goal.score * goal_commitment_bump);
    goal.commitment = goal_commitment_bump;
    entity.components.goal = goal;
    entity.components.path = undefined;
}

function return_to_normal_mode(entity: entity_type | undefined): void {
    if (is_missing(entity)) {
        return;
    }
    const worker = entity as entity_type;
    const state = worker.components.share_state;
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

// She walks away from her deal because another goal won: both partners go back to normal mode.
export function leave_share_deal(manager: entity_manager_definition, entity: entity_type): void {
    const deal = entity.components.share_state?.deal;
    if (is_missing(deal)) {
        return;
    }
    const is_giver = is(deal!.giver_id, "equal_to", entity.id);
    const partner = manager.get(is_giver ? deal!.receiver_id : deal!.giver_id);
    const partner_holds_this_deal = holds_same_deal(partner, deal!);
    return_to_normal_mode(entity);
    if (partner_holds_this_deal) {
        return_to_normal_mode(partner);
    }
}

// The room she stands in, or null between rooms.
export function room_of(manager: entity_manager_definition, entity: entity_type): string | null {
    const center = get_entity_center(entity);
    return section_id_at_world(manager, center.x, center.y);
}

// The two partners stand in the same room, so the unit can change hands.
export function partners_share_room(manager: entity_manager_definition, left: entity_type, right: entity_type): boolean {
    const left_room = room_of(manager, left);
    if (is_missing(left_room)) {
        return false;
    }
    return is(left_room, "equal_to", room_of(manager, right));
}

// Keeps a meet point this far inside a room's walls, so a walker standing on it is clearly in the room.
const meet_point_inset = 24;

// The point of a room closest to `point`, kept a little inside its walls.
function nearest_point_in_room(manager: entity_manager_definition, room_id: string, point: { x: number; y: number }): { x: number; y: number } {
    const rects = chamber_rects_for_section(manager, room_id) ?? [];
    let best = { x: point.x, y: point.y };
    let best_distance = Number.POSITIVE_INFINITY;
    for (const rect of rects) {
        const inset_x = Math.min(meet_point_inset, rect.w / 2);
        const inset_y = Math.min(meet_point_inset, rect.h / 2);
        const x = Math.min(rect.x + rect.w - inset_x, Math.max(rect.x + inset_x, point.x));
        const y = Math.min(rect.y + rect.h - inset_y, Math.max(rect.y + inset_y, point.y));
        const away = distance(x, y, point.x, point.y);
        if (is(away, "lower_than", best_distance)) {
            best = { x, y };
            best_distance = away;
        }
    }
    return best;
}

// Where the partners meet: a room on the way between them, about halfway along the rooms that join them,
// so both walk toward each other. In that room, the spot closest to the straight halfway point between them.
// Two workers already in one room meet where they stand. Outside every room, the straight halfway point.
export type meet_point_type = { x: number; y: number; room_id: string | null };

function halfway_between(left: entity_type, right: entity_type): { x: number; y: number } {
    const left_center = get_entity_center(left);
    const right_center = get_entity_center(right);
    return { x: (left_center.x + right_center.x) / 2, y: (left_center.y + right_center.y) / 2 };
}

// Where two workers agree to meet: always in a room both of them know.
// Both standing in rooms: the middle room of the shortest walk between them through rooms both know.
// Otherwise (no such walk, or one of them between rooms): the room both know closest to halfway between them.
// Null when they know no room in common: they cannot agree on a place, so they do not meet.
// Two workers without sight (older saves), or a world without rooms, meet as before: the middle room of the shortest walk, or halfway.
export function share_meet_point(manager: entity_manager_definition, giver: entity_type, receiver: entity_type): meet_point_type | null {
    const halfway = halfway_between(giver, receiver);
    const giver_room = room_of(manager, giver);
    const receiver_room = room_of(manager, receiver);
    // In a world without rooms there is nothing to know, so sight does not limit where they meet.
    const sighted = (has_sight(giver) || has_sight(receiver)) && rts2_has_rooms(manager);
    const both_know = (room_id: string): boolean => knows_room(giver, room_id) && knows_room(receiver, room_id);
    if (not(is_missing(giver_room)) && not(is_missing(receiver_room))) {
        const path = rts2_room_path(manager, giver_room!, receiver_room!, sighted ? both_know : null);
        if (not(is_missing(path))) {
            const middle_room = path![Math.floor((path!.length - 1) / 2)]!;
            return { ...nearest_point_in_room(manager, middle_room, halfway), room_id: middle_room };
        }
    }
    if (!sighted) {
        return { ...halfway, room_id: null };
    }
    const known_by_one = has_sight(giver) ? known_room_ids(giver) : known_room_ids(receiver);
    let best: { room_id: string; away: number } | null = null;
    for (const room_id of known_by_one) {
        if (!both_know(room_id)) continue;
        const center = rts2_room(manager, room_id)?.center;
        if (center === undefined) continue;
        const away = distance(center.x, center.y, halfway.x, halfway.y);
        if (best === null || away < best.away) best = { room_id, away };
    }
    if (best === null) return null;
    return { ...nearest_point_in_room(manager, best.room_id, halfway), room_id: best.room_id };
}

// She stands in her deal's meet room, so she can stop walking and wait there for her partner.
export function stands_in_meet_room(manager: entity_manager_definition, entity: entity_type): boolean {
    const meet_room = entity.components.share_state?.deal?.meet_room_id;
    if (is_missing(meet_room)) {
        return false;
    }
    return is(room_of(manager, entity), "equal_to", meet_room);
}

// Both partners switch to sharing mode with the same deal and a meet point inside a room (see share_meet_point).
export function accept_share_offer(
    manager: entity_manager_definition,
    giver: entity_type,
    receiver: entity_type,
    offer: share_offer_type,
    tick: number,
    meet: meet_point_type = share_meet_point(manager, giver, receiver) ?? { ...halfway_between(giver, receiver), room_id: null },
): share_deal_type {
    const deal: share_deal_type = {
        giver_id: giver.id,
        receiver_id: receiver.id,
        resource_id: offer.resource_id,
        urgency: offer.urgency,
        meet_x: meet.x,
        meet_y: meet.y,
        meet_room_id: meet.room_id,
        expires_tick: tick + share_deal_lifetime_ticks,
    };
    enter_sharing_mode(giver, deal);
    enter_sharing_mode(receiver, deal);
    return deal;
}

// Each asker accepts her best offer: most urgent wish first, then the closest giver still in normal mode.
// An offer is taken only when the meeting, bumped, beats both partners' current goals; otherwise she tries the next one.
// The meeting is weighed at what the whole swap is worth (see basket_worth), never less than the offer's own unit.
export function accept_best_offers(manager: entity_manager_definition, workers: readonly entity_type[], tick: number): void {
    for (const receiver of workers) {
        if (is_sharing(receiver)) {
            continue;
        }
        const offers = [...(receiver.components.share_state?.offers ?? [])];
        offers.sort((left, right) => {
            const by_urgency = right.urgency - left.urgency;
            if (by_urgency !== 0) {
                return by_urgency;
            }
            return distance_between(receiver, manager.get(left.giver_id)!) - distance_between(receiver, manager.get(right.giver_id)!);
        });
        for (const offer of offers) {
            const giver = manager.get(offer.giver_id);
            if (is_missing(giver)) {
                continue;
            }
            if (not(is_normal_share_worker(giver!))) {
                continue;
            }
            // They must agree on a room both of them know; without one, try the next offer.
            const meet = share_meet_point(manager, giver!, receiver);
            if (is_missing(meet)) {
                continue;
            }
            // The meeting is worth everything the two could swap once together, not only the offer's one unit.
            // The deal keeps that worth, so the walk keeps winning on both scoreboards until they meet.
            const worth = Math.max(offer.urgency, basket_worth(giver!, receiver, tick));
            const both_want_to_meet = all_of(
                meeting_beats_current_goal(giver!, meet!, worth),
                meeting_beats_current_goal(receiver, meet!, worth),
            );
            if (not(both_want_to_meet)) {
                continue;
            }
            accept_share_offer(manager, giver!, receiver, { ...offer, urgency: worth }, tick, meet!);
            break;
        }
        receiver.components.share_state!.offers = [];
    }
}

// One round for workers in normal mode: rewrite wishlists, send offers, accept one each.
// Workers in sharing mode are left out: their wishes stay frozen and they neither ask nor listen.
export function run_share_listen_round(manager: entity_manager_definition, tick: number): void {
    for (const worker of manager.query(["share_state"])) {
        forget_old_asks(worker, tick);
    }
    const workers = manager.query(["share_state", "mana", "location", "team"]).filter(is_normal_share_worker);
    for (const worker of workers) {
        const state = worker.components.share_state!;
        state.wishes = wishlist_for(worker);
        state.offers = [];
    }
    // Offers are made and taken at any time of day, between teammates who stand in the same room.
    send_share_offers(manager, workers, tick);
    accept_best_offers(manager, workers, tick);
}

// She forgets every ask she heard more than share_ask_memory_hours ago: a pricing point expires.
export function forget_old_asks(entity: entity_type, tick: number): void {
    const heard = entity.components.share_state?.heard;
    if (heard === undefined) {
        return;
    }
    const oldest = tick - rts2_hours_to_ticks(share_ask_memory_hours);
    let forgot = false;
    for (const [resource_id, asks] of Object.entries(heard)) {
        if (asks === undefined) continue;
        for (const [asker_id, ask] of Object.entries(asks)) {
            if (ask.tick < oldest) {
                delete asks[Number(asker_id)];
                forgot = true;
            }
        }
        if (Object.keys(asks).length === 0) delete heard[resource_id];
    }
    if (forgot) mark_heard_changed(entity);
}

// ---------- the ledger ----------

// Writes one handover into her ledger, dropping her oldest line once it is full.
export function write_ledger_line(entity: entity_type, line: share_ledger_line_type): void {
    const state = entity.components.share_state;
    if (is_missing(state)) {
        return;
    }
    const ledger = state!.ledger ?? [];
    ledger.push(line);
    const overflow = ledger.length - share_ledger_max_lines;
    if (is(overflow, "larger_than", 0)) {
        ledger.splice(0, overflow);
    }
    state!.ledger = ledger;
}

// ---------- the meeting ----------

// The two partners stand close together. Mating uses it; sharing hands over once both are in the same room instead.
export function partners_can_trade(left: entity_type, right: entity_type): boolean {
    return is(distance_between(left, right), "lower_or_equal_than", share_meet_range);
}

function holds_same_deal(entity: entity_type | undefined, deal: share_deal_type): boolean {
    if (is_missing(entity)) {
        return false;
    }
    const other = (entity as entity_type).components.share_state?.deal;
    if (is_missing(other)) {
        return false;
    }
    return all_of(is(other!.giver_id, "equal_to", deal.giver_id), is(other!.receiver_id, "equal_to", deal.receiver_id));
}

// Why the deal is cancelled now, or null while it still stands.
export function share_cancel_reason(
    manager: entity_manager_definition,
    giver: entity_type,
    deal: share_deal_type,
    tick: number,
): string | null {
    const receiver = manager.get(deal.receiver_id);
    if (not(holds_same_deal(receiver, deal))) {
        return "partner_left";
    }
    const someone_died = any_of(unit_is_dead(giver), unit_is_dead(receiver as entity_type));
    if (someone_died) {
        return "death";
    }
    const has_expired = is(tick, "larger_or_equal_than", deal.expires_tick);
    if (has_expired) {
        return "expired";
    }
    const giver_ran_out = is(held_resource_amount(giver, deal.resource_id), "lower_than", 1);
    if (giver_ran_out) {
        return "giver_ran_out";
    }
    return null;
}

// One unit of one resource moves from giver to receiver.
// It is counted in both partners' trade stats and written in both ledgers, each with what it was worth to each side
// right before it moved. The giver writes what giving it cost her in "gave";
// the receiver writes what the unit is worth to her, plus her gratitude, in "got".
function hand_over_one(giver: entity_type, receiver: entity_type, resource_id: rts2_resource_id_type, tick: number): void {
    const cost_to_giver = giving_cost(giver, resource_id, tick);
    const worth_to_receiver = receiving_worth(receiver, resource_id, tick);
    const giver_factor = trade_priority_factor(giver, resource_id);
    const receiver_factor = trade_priority_factor(receiver, resource_id);
    // The ledger keeps the prices that decided the handover: what the giver kept it at, what the receiver asked.
    const giver_priority = round_to_hundredths(keep_price(giver, resource_id, held_resource_amount(giver, resource_id) - 1));
    const receiver_priority = round_to_hundredths(request_price(receiver, resource_id, held_resource_amount(receiver, resource_id)));
    count_trade_out(giver, resource_id, held_resource_amount(giver, resource_id), giver_factor);
    count_trade_in(receiver, resource_id, held_resource_amount(receiver, resource_id), receiver_factor);
    const got_worth = worth_to_receiver * share_got_worth_share * (1 + share_gratitude(receiver));
    write_in_books(giver, receiver.id, "gave", cost_to_giver);
    write_in_books(receiver, giver.id, "got", got_worth);
    giver.components.mana![resource_id] = held_resource_amount(giver, resource_id) - 1;
    receiver.components.mana![resource_id] = held_resource_amount(receiver, resource_id) + 1;
    write_ledger_line(giver, {
        tick,
        partner_id: receiver.id,
        resource_id,
        side: "out",
        priority: giver_priority,
        partner_priority: receiver_priority,
        entry: -round_to_hundredths(cost_to_giver),
        balance: round_to_hundredths(bottom_line_with(giver, receiver.id)),
        trust: round_to_hundredths(trust_in(giver, receiver.id)),
    });
    write_ledger_line(receiver, {
        tick,
        partner_id: giver.id,
        resource_id,
        side: "in",
        priority: receiver_priority,
        partner_priority: giver_priority,
        entry: round_to_hundredths(got_worth),
        balance: round_to_hundredths(bottom_line_with(receiver, giver.id)),
        trust: round_to_hundredths(trust_in(receiver, giver.id)),
    });
    giver.components.share_state!.given = (giver.components.share_state!.given ?? 0) + 1;
    receiver.components.share_state!.received = (receiver.components.share_state!.received ?? 0) + 1;
}

// Once together, the two keep trading in the same tick: each in turn reads the other's fresh wishlist
// and gives what she can spare, both ways, until neither gives anything more or the meeting's cap is reached.
// Each unit is judged with the same share score as an offer, with the trust the earlier units just built.
// Returns how many units moved, counting the deal's own unit.
function trade_while_both_willing(left: entity_type, right: entity_type, tick: number, already_moved: number, max_units: number): number {
    let moved = already_moved;
    while (is(moved, "lower_than", max_units)) {
        let anything_moved = false;
        for (const [from, to] of [
            [left, right],
            [right, left],
        ] as const) {
            if (not(is(moved, "lower_than", max_units))) {
                break;
            }
            to.components.share_state!.wishes = wishlist_for(to);
            hear_asks(from, to, tick);
            const offer = offer_for(from, to, tick);
            if (is_missing(offer)) {
                continue;
            }
            hand_over_one(from, to, offer!.resource_id, tick);
            moved = moved + 1;
            anything_moved = true;
        }
        if (not(anything_moved)) {
            break;
        }
    }
    return moved;
}

// Seen from each giver: cancel a broken deal, or, once both partners stand in the same room,
// hand the deal's unit over and keep trading in the same tick while either still gives (see trade_while_both_willing).
// Either way, both go back to normal mode. max_units caps one meeting; 1 moves only the deal's unit.
export function run_share_trades(manager: entity_manager_definition, tick: number, max_units: number = share_batch_max_units): void {
    for (const giver of [...manager.query(["share_state"])]) {
        const deal = giver.components.share_state?.deal;
        if (is_missing(deal)) {
            continue;
        }
        const is_giver = is(deal!.giver_id, "equal_to", giver.id);
        if (not(is_giver)) {
            continue;
        }
        const receiver = manager.get(deal!.receiver_id);
        const cancel_reason = share_cancel_reason(manager, giver, deal!, tick);
        if (not(is_missing(cancel_reason))) {
            const receiver_shares_this_deal = holds_same_deal(receiver, deal!);
            return_to_normal_mode(giver);
            if (receiver_shares_this_deal) {
                return_to_normal_mode(receiver);
            }
            continue;
        }
        if (not(partners_share_room(manager, giver, receiver!))) {
            continue;
        }
        hand_over_one(giver, receiver!, deal!.resource_id, tick);
        trade_while_both_willing(giver, receiver!, tick, 1, max_units);
        return_to_normal_mode(giver);
        return_to_normal_mode(receiver);
    }
}
