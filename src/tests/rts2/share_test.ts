import { test } from "node:test";
import { with_rts2_sight } from "../../04_builders/with_rts2_sight";
import { learn_room } from "../../03_helpers/rts2/rts2_sight";
import { equal, deepEqual } from "node:assert/strict";
import { pipe } from "remeda";
import type { entity_type } from "../../01_types/entity";
import type { entity_manager_definition } from "../../02_engine/entity_manager";
import type { desire_knob_type } from "../../01_types/rts2/desire_knob";
import { with_team } from "../../04_builders/with_team";
import { with_hp } from "../../04_builders/with_hp";
import { with_location } from "../../04_builders/with_location";
import { with_mana } from "../../04_builders/with_mana";
import { with_goal } from "../../04_builders/with_goal";
import { with_desire_knobs } from "../../04_builders/with_desire_knobs";
import { with_share_generosity } from "../../04_builders/with_share_generosity";
import { with_share_state } from "../../04_builders/with_share_state";
import { with_rts2_stats } from "../../04_builders/with_rts2_stats";
import { goal_score } from "../../01_types/goal_score";
import { goal_system_definition } from "../../09_systems/goal_system";
import { share_rule } from "../../03_helpers/rts2/rts2_share_rule";
import { priority_worth, share_giving_cost } from "../../03_helpers/rts2/rts2_share_cost";
import {
    inherit_generosity,
    is_sharing,
    trust_in,
    request_price,
    keep_price,
    book_with,
    score_credit_level,
    credit_level,
    run_share_listen_round,
    run_share_trades,
    wishlist_for,
    wish_urgency,
    giving_urgency,
    share_partner_id,
    write_ledger_line,
    round_to_hundredths,
    giving_cost,
    receiving_worth,
    own_price,
    bottom_line_with,
    trust_covers,
    write_in_books,
    hear_asks,
    offer_for,
    ask_is_enough,
    has_inner_price,
} from "../../03_helpers/rts2/rts2_share";
import { market_price } from "../../03_helpers/rts2/rts2_heard_price";
import { rts2_hours_to_ticks } from "../../03_helpers/rts2/rts2_clock";
import { with_rts2_skills } from "../../04_builders/with_rts2_skills";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import { desire_knob_hunger } from "../../03_helpers/rts2/rts2_desire_knobs";
import { trade_ledger_by_partner } from "../../03_helpers/rts2/rts2_trade_ledger";
import { list_filter_allows } from "../../03_helpers/rts2/rts2_world_board";
import { trade_priority_factor } from "../../03_helpers/rts2/rts2_trade_usefulness";
import { unit_priority } from "../../03_helpers/rts2/rts2_trade_stats";
import { share_deal_lifetime_ticks, share_ledger_max_lines, share_meet_range, share_middleman_request_share, share_middleman_stack, share_trade_gap, share_trust_range } from "../../07_data/identities/share";
import { with_rts2_lineage } from "../../04_builders/with_rts2_lineage";
import { empty_manager, test_rng } from "./support/rts2_test_world";

// Sun matters at 20 while she holds 2 or fewer, and is silent from 6 up.
const sun_knob: desire_knob_type = { resource_id: "sun", importance: 20, too_little: 2, enough: 6 };

// A hungrier sun knob, so the rungs of the keep line sit far apart: on rung 1 she keeps 4, on rung 2 she keeps 2, on rung 3 she keeps 1.
const big_sun_knob: desire_knob_type = { resource_id: "sun", importance: 20, too_little: 8, enough: 12 };

// A dear sun knob: her 5th sun is worth 80 × ((5/8)^0.3 - (4/8)^0.3) = 4.50 and her 4th 5.37, above a stranger's credit of 4,
// while an asker on the plain sun knob holding none asks far more for his first.
const dear_sun_knob: desire_knob_type = { resource_id: "sun", importance: 80, too_little: 8, enough: 12 };

function spawn_sharer(
    manager: entity_manager_definition,
    x: number,
    sun: number,
    generosity: number,
    team = "P1",
    knobs: desire_knob_type[] = [sun_knob],
    starting_trust: number = share_trust_range.max,
): entity_type {
    const worker = pipe(
        manager.spawn(),
        with_team(team as never),
        with_hp(10),
        with_location(x, 0, 0),
        with_mana(20),
        with_goal(),
        with_desire_knobs(knobs),
        with_share_state(starting_trust),
        with_share_generosity(generosity),
        with_rts2_stats(),
    );
    worker.components.mana!.sun = sun;
    return worker;
}

// One room of the board: workers inside it can hand units over; sharing needs both partners in the same room.
function spawn_room(manager: entity_manager_definition, section_id: string, x: number, w: number, neighbors: string[] = []): void {
    pipe(manager.spawn(), (e) => {
        e.components.board_game_section = {
            kind: "chamber",
            section_id,
            section_type: "board_cell",
            chamber_role: "room",
            center: { x: x + w / 2, y: 0 },
            rects: [{ x, y: -500, w, h: 1000 }],
            neighbor_section_ids: neighbors,
        } as never;
        return e;
    });
}

// A manager with one wide room around the origin, where every sharer in these tests stands unless a test says otherwise.
function manager_with_room(): entity_manager_definition {
    const manager = empty_manager();
    spawn_room(manager, "hall", -100, 10000);
    return manager;
}

function goal_target(entity: entity_type): unknown {
    const goal = entity.components.goal;
    return goal?.type === "meet" ? goal.target_id : null;
}

test("share_rule_shares_when_weighed_request_beats_own_urgency", () => {
    equal(share_rule({ requester_urgency: 20, listener_urgency: 5, listener_generosity: 1, listener_trust: 1, giving_cost_floor: 3 }).share, true);
    equal(share_rule({ requester_urgency: 20, listener_urgency: 25, listener_generosity: 0.5, listener_trust: 1, giving_cost_floor: 3 }).share, false);
    equal(share_rule({ requester_urgency: 0, listener_urgency: 0, listener_generosity: 2, listener_trust: 1, giving_cost_floor: 3 }).share, false);
});

test("a_gift_is_never_handed_straight_back", () => {
    // Every holding pair and every generosity: if she gives one sun to him, he never gives it back.
    const manager = empty_manager();
    for (const generosity of [0, 0.5, 0.9, 1]) {
        for (let her_sun = 1; her_sun <= 8; her_sun = her_sun + 1) {
            for (let his_sun = 0; his_sun <= 8; his_sun = his_sun + 1) {
                const her = spawn_sharer(manager, 0, her_sun, generosity);
                const him = spawn_sharer(manager, 0, his_sun, generosity);
                const gives = share_rule({
                    requester_urgency: wish_urgency(him, "sun"),
                    listener_urgency: giving_urgency(her, "sun"),
                    listener_generosity: generosity,
                    listener_trust: 1,
                    giving_cost_floor: 3,
                }).share;
                if (!gives) {
                    continue;
                }
                her.components.mana!.sun = her_sun - 1;
                him.components.mana!.sun = his_sun + 1;
                const gives_back = share_rule({
                    requester_urgency: wish_urgency(her, "sun"),
                    listener_urgency: giving_urgency(him, "sun"),
                    listener_generosity: generosity,
                    listener_trust: 1,
                    giving_cost_floor: 3,
                }).share;
                equal(gives_back, false);
            }
        }
    }
});

test("a_bent_curve_lets_a_real_gap_win_but_not_a_near_tie", () => {
    const manager = empty_manager();
    // Sun is silent from 6 up. At 3 she wants it at 20 * (3/4)^2 = 11.25; giving her 5th leaves her at 4: 20 * (2/4)^2 = 5.
    const poor = spawn_sharer(manager, 0, 3, 0.5);
    const rich = spawn_sharer(manager, 0, 5, 0.5);
    equal(wish_urgency(poor, "sun"), 11.25);
    equal(giving_urgency(rich, "sun"), 5);
    // Holding 4 and 5, the gift would only swap who holds 4: no trade.
    // At generosity 0.2 and full trust the weight is 0.6.
    // On a straight line (15 vs 10) that weight would block the poor one; the bend (11.25 * 0.6 = 6.75 vs 5) lets it through.
    const near = spawn_sharer(manager, 0, 4, 0.5);
    equal(share_rule({ requester_urgency: wish_urgency(near, "sun"), listener_urgency: giving_urgency(rich, "sun"), listener_generosity: 0.5, listener_trust: 1, giving_cost_floor: 3 }).share, false);
    equal(share_rule({ requester_urgency: wish_urgency(poor, "sun"), listener_urgency: giving_urgency(rich, "sun"), listener_generosity: 0.2, listener_trust: 1, giving_cost_floor: 3 }).share, true);
});

test("wishlist_asks_for_what_she_uses_and_passes_on_what_she_has_heard_others_need", () => {
    const manager = empty_manager();
    const knobs: desire_knob_type[] = [
        { resource_id: "sun", importance: 10, too_little: 2, enough: 6 },
        { resource_id: "water", importance: 30, too_little: 2, enough: 6 },
        { resource_id: "coffee", importance: 20, too_little: 2, enough: 6 },
        { resource_id: "juice", importance: 15, too_little: 2, enough: 6 },
        { resource_id: "cake", importance: 3, too_little: 2, enough: 6 },
        { resource_id: "mug", importance: 14, too_little: 2, enough: 6 },
        { resource_id: "fruit", importance: 12, too_little: 2, enough: 6 },
    ];
    // She knows no recipes, so she uses only what she consumes: sun, fruit, juice and cake.
    const asker = spawn_sharer(manager, 0, 0, 1, "P1", knobs);
    const used = ["sun", "juice", "cake", "fruit"];
    const expected = used
        .map((id, index) => ({ id, price: own_price(asker, id as rts2_resource_id_type, 0), index }))
        .sort((a, b) => b.price - a.price || a.index - b.index)
        .map((entry) => entry.id);
    deepEqual(
        wishlist_for(asker).map((wish) => wish.resource_id),
        expected,
    );
    equal(wishlist_for(asker)[0]!.quantity, 1);
    // Juice is crafted and she drinks it: it asks at more than its curve alone.
    equal(own_price(asker, "juice", 0) > 15 * Math.sqrt(1 / 2), true);
    // A mug has no price of her own. Once she has heard a brewer ask for one at 6, she asks for it at 70% of that, to pass it on.
    const brewer = pipe(spawn_sharer(manager, 40, 0, 1, "P1", [{ resource_id: "mug", importance: 20, too_little: 2, enough: 6 }]), with_rts2_skills(["brew_coffee"]));
    brewer.components.share_state!.wishes = [{ resource_id: "mug", quantity: 1, urgency: 6 }];
    hear_asks(asker, brewer, 5);
    const mug_wish = wishlist_for(asker).find((wish) => wish.resource_id === "mug");
    equal(Math.abs(mug_wish!.urgency - 6 * share_middleman_request_share) < 1e-9, true);
    // Holding two already, she stops asking.
    asker.components.mana!.mug = share_middleman_stack;
    equal(wishlist_for(asker).some((wish) => wish.resource_id === "mug"), false);
    const full = spawn_sharer(manager, 0, 6, 1);
    equal(wishlist_for(full).length, 0);
});

test("a_middleman_ask_is_not_counted_in_what_she_has_heard", () => {
    const manager = empty_manager();
    const listener = spawn_sharer(manager, 0, 0, 1);
    const brewer = pipe(spawn_sharer(manager, 40, 0, 1, "P1", [{ resource_id: "mug", importance: 20, too_little: 2, enough: 6 }]), with_rts2_skills(["brew_coffee"]));
    const middleman = spawn_sharer(manager, 80, 0, 1);
    brewer.components.share_state!.wishes = [{ resource_id: "mug", quantity: 1, urgency: 6 }];
    middleman.components.share_state!.wishes = [{ resource_id: "mug", quantity: 1, urgency: 1 }];
    hear_asks(listener, brewer, 5);
    hear_asks(listener, middleman, 6);
    equal(market_price(listener, "mug"), 6);
});

test("offer_accepted_puts_both_in_sharing_mode_with_meet_goals", () => {
    const manager = manager_with_room();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 250, 6, 1);
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), true);
    equal(is_sharing(listener), true);
    const deal = asker.components.share_state!.deal;
    equal(deal?.giver_id, listener.id);
    equal(deal?.receiver_id, asker.id);
    equal(deal?.resource_id, "sun");
    equal(deal?.meet_x, 125);
    equal(goal_target(asker), listener.id);
    equal(goal_target(listener), asker.id);
});

test("no_offer_from_another_room_or_a_foreign_listener", () => {
    const manager = manager_with_room();
    spawn_room(manager, "far", 10000, 1000);
    const asker = spawn_sharer(manager, 0, 0, 1);
    spawn_sharer(manager, 10500, 6, 2);
    spawn_sharer(manager, 50, 6, 2, "P2");
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
});

test("a_giver_accepted_by_one_asker_is_not_taken_by_another", () => {
    const manager = manager_with_room();
    const first = spawn_sharer(manager, 0, 0, 1);
    const second = spawn_sharer(manager, 20, 0, 1);
    const listener = spawn_sharer(manager, 100, 6, 1);
    run_share_listen_round(manager, 10);
    equal(is_sharing(first), true);
    equal(is_sharing(second), false);
    equal(listener.components.share_state!.deal?.receiver_id, first.id);
});

test("sharing_workers_neither_ask_nor_listen_and_keep_their_wishes", () => {
    const manager = manager_with_room();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 250, 6, 1);
    run_share_listen_round(manager, 10);
    const frozen = asker.components.share_state!.wishes;
    asker.components.mana!.sun = 5;
    const newcomer = spawn_sharer(manager, 10, 0, 1);
    run_share_listen_round(manager, 25);
    equal(asker.components.share_state!.wishes, frozen);
    equal(listener.components.share_state!.deal?.receiver_id, asker.id);
    equal(is_sharing(newcomer), false);
});

test("goal_system_keeps_a_sharing_worker_on_her_meet_goal", () => {
    const manager = manager_with_room();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 250, 6, 1);
    run_share_listen_round(manager, 10);
    listener.components.goal = { type: "idle", assigner: "ai", status: "progress", score: goal_score(500) };
    new goal_system_definition().update(manager, test_rng(), 20);
    equal(goal_target(listener), asker.id);
});

test("trade_moves_one_unit_once_the_partners_stand_in_the_same_room", () => {
    const manager = empty_manager();
    // Two rooms side by side: the west one from 0 to 200, the east one from 200 to 600.
    spawn_room(manager, "west", 0, 200);
    spawn_room(manager, "east", 200, 400);
    // Both stand in the east room, so they hear each other and agree on a deal.
    const asker = spawn_sharer(manager, 250, 0, 1);
    const listener = spawn_sharer(manager, 560, 6, 1);
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), true);
    // The asker steps into the west room before they trade: nothing moves yet.
    asker.components.location!.x.set(150);
    run_share_trades(manager, 11, 1);
    equal(asker.components.mana!.sun, 0);
    // Once both stand in the east room again, far apart or not, the unit changes hands.
    asker.components.location!.x.set(210);
    run_share_trades(manager, 12, 1);
    equal(asker.components.mana!.sun, 1);
    equal(listener.components.mana!.sun, 5);
    equal(is_sharing(asker), false);
    equal(is_sharing(listener), false);
    equal(asker.components.goal?.type, "idle");
    equal(listener.components.share_state!.given, 1);
    equal(asker.components.share_state!.received, 1);
    equal(listener.components.rts2_stats!.trades_out, 1);
    equal(asker.components.rts2_stats!.trades_in, 1);
});

test("a_handover_is_written_in_both_partners_ledgers_with_its_tick", () => {
    const manager = manager_with_room();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 50, 6, 1);
    run_share_listen_round(manager, 10);
    // What one sun was worth to each, read before it moved: the giver at 5 left, the asker at the 0 she held.
    const giver_priority = round_to_hundredths(unit_priority(listener, "sun", 5));
    const asker_priority = round_to_hundredths(unit_priority(asker, "sun", 0));
    run_share_trades(manager, 12, 1);
    // Each line also keeps what it wrote in her books (- gave, + got) and her balance and trust with the partner right after.
    const gave = book_with(listener, asker.id).gave;
    const got = book_with(asker, listener.id).got;
    deepEqual(listener.components.share_state!.ledger, [
        { tick: 12, partner_id: asker.id, resource_id: "sun", side: "out", priority: giver_priority, partner_priority: asker_priority,
            entry: -gave, balance: -gave, trust: trust_in(listener, asker.id) },
    ]);
    deepEqual(asker.components.share_state!.ledger, [
        { tick: 12, partner_id: listener.id, resource_id: "sun", side: "in", priority: asker_priority, partner_priority: giver_priority,
            entry: got, balance: got, trust: trust_in(asker, listener.id) },
    ]);
    equal(asker_priority > giver_priority, true);
});

test("the_trade_ledger_groups_by_partner_most_recent_first_and_drops_its_oldest_lines", () => {
    const manager = empty_manager();
    const worker = spawn_sharer(manager, 0, 0, 1);
    write_ledger_line(worker, { tick: 5, partner_id: 7, resource_id: "sun", side: "in" });
    write_ledger_line(worker, { tick: 9, partner_id: 8, resource_id: "fruit", side: "out" });
    write_ledger_line(worker, { tick: 12, partner_id: 7, resource_id: "sun", side: "out" });
    const partners = trade_ledger_by_partner(worker);
    deepEqual(
        partners.map((p) => [p.partner_id, p.received, p.given, p.lines.map((l) => l.tick)]),
        [
            [7, 1, 1, [12, 5]],
            [8, 0, 1, [9]],
        ],
    );
    // Picking sun keeps only the sun handovers, in and out; the partner who only got fruit drops out.
    deepEqual(
        trade_ledger_by_partner(worker, (id) => id === "sun").map((p) => [p.partner_id, p.received, p.given, p.lines.map((l) => l.tick)]),
        [[7, 1, 1, [12, 5]]],
    );
    for (let tick = 100; tick < 100 + share_ledger_max_lines; tick++) {
        write_ledger_line(worker, { tick, partner_id: 9, resource_id: "sun", side: "in" });
    }
    const ledger = worker.components.share_state!.ledger!;
    equal(ledger.length, share_ledger_max_lines);
    equal(ledger[0]!.tick, 100);
});

test("picking_coffee_keeps_the_trades_of_coffee_and_its_parts", () => {
    const manager = empty_manager();
    const worker = spawn_sharer(manager, 0, 0, 1);
    write_ledger_line(worker, { tick: 5, partner_id: 7, resource_id: "coffee_beverage", side: "out" });
    write_ledger_line(worker, { tick: 6, partner_id: 7, resource_id: "hot_water", side: "in" });
    write_ledger_line(worker, { tick: 7, partner_id: 8, resource_id: "mug", side: "in" });
    write_ledger_line(worker, { tick: 8, partner_id: 9, resource_id: "fruit", side: "out" });
    const coffee = { tier: null, item: "coffee_beverage" };
    deepEqual(
        trade_ledger_by_partner(worker, (id) => list_filter_allows(coffee, id)).map((p) => [p.partner_id, p.lines.map((l) => l.resource_id)]),
        [
            [8, ["mug"]],
            [7, ["hot_water", "coffee_beverage"]],
        ],
    );
});

test("credit_starts_at_4_and_doubles_at_10_100_and_1000_traded", () => {
    // score_credit_level: 0 below 10 traded, then one more step each time the volume grows tenfold (log10).
    equal(score_credit_level(0), 0);
    equal(score_credit_level(9.99), 0);
    equal(score_credit_level(10), 1);
    equal(score_credit_level(99), 1);
    equal(score_credit_level(100), 2);
    equal(score_credit_level(1000), 3);
    // credit_level: 4 doubled per step (pow2): 4, 8, 16, 32, 64.
    equal(credit_level(0), 4);
    equal(credit_level(1), 8);
    equal(credit_level(2), 16);
    equal(credit_level(3), 32);
    equal(credit_level(4), 64);
});

test("trust_is_naiveness_plus_the_credit_of_everything_traded_both_ways", () => {
    const manager = empty_manager();
    const worker = spawn_sharer(manager, 0, 0, 1, "P1", [sun_knob], 2);
    // A stranger: her naiveness plus the starting credit of 4.
    equal(trust_in(worker, 7), 2 + 4);
    // 100 traded (60 given, 40 got) reaches the second step: credit 16. Her bottom line is 40 - 60 = -20.
    worker.components.share_state!.books = { 7: { gave: 60, got: 40 } };
    equal(trust_in(worker, 7), 2 + 16);
    equal(bottom_line_with(worker, 7), -20);
    // 1000 traded: the third step, credit 32.
    worker.components.share_state!.books = { 7: { gave: 500, got: 500 } };
    equal(trust_in(worker, 7), 2 + 32);
});

test("she_gives_while_her_bottom_line_stays_within_her_trust", () => {
    const manager = empty_manager();
    const worker = spawn_sharer(manager, 0, 0, 1, "P1", [sun_knob], 2);
    // 100 traded: trust 2 + 16 = 18. Her bottom line is +10, so she can give up to 28 worth.
    worker.components.share_state!.books = { 7: { gave: 45, got: 55 } };
    equal(trust_covers(worker, 7, 28), true);
    equal(trust_covers(worker, 7, 28.5), false);
    // A stranger, giving only one way: trust 2 + 4 = 6, so she gives 6 units worth 1 and stops.
    let given = 0;
    while (trust_covers(worker, 9, 1)) {
        write_in_books(worker, 9, "gave", 1);
        given = given + 1;
    }
    equal(given, 6);
});

test("a_meeting_trades_both_ways_in_one_tick_until_neither_gives_more", () => {
    const manager = manager_with_room();
    const fruit_knob: desire_knob_type = { resource_id: "fruit", importance: 20, too_little: 2, enough: 6 };
    // She has no sun and plenty of fruit; he has plenty of sun and no fruit. Both are generous and trust each other fully.
    const asker = spawn_sharer(manager, 0, 0, 1, "P1", [sun_knob, fruit_knob]);
    const listener = spawn_sharer(manager, 50, 6, 1, "P1", [sun_knob, fruit_knob]);
    asker.components.mana!.fruit = 6;
    run_share_listen_round(manager, 10);
    run_share_trades(manager, 11);
    // One meeting, one tick: sun flows her way and fruit flows his way while the ask is at least 1.5 times the giver's keep price.
    // So they meet at even (3 and 3), and stop: past it the asker would be asking less than the giver keeps it at.
    equal(asker.components.mana!.sun, 3);
    equal(listener.components.mana!.sun, 3);
    equal(asker.components.mana!.fruit, 3);
    equal(listener.components.mana!.fruit, 3);
    equal(asker.components.share_state!.ledger!.every((line) => line.tick === 11), true);
    equal(is_sharing(asker), false);
    equal(is_sharing(listener), false);
});

test("a_meeting_stops_at_the_batch_cap", () => {
    const manager = manager_with_room();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 50, 6, 1);
    run_share_listen_round(manager, 10);
    run_share_trades(manager, 11, 2);
    equal(asker.components.mana!.sun, 2);
    equal(listener.components.mana!.sun, 4);
});

test("workers_in_different_rooms_hear_each_other_only_when_each_knows_the_other_room", () => {
    const manager = empty_manager();
    // Three rooms in a row: west (0-200), a pipe in the middle (200-400), east (400-600). The two stand 540 apart, inside the hearing range.
    spawn_room(manager, "west", 0, 200, ["middle"]);
    spawn_room(manager, "middle", 200, 200, ["west", "east"]);
    spawn_room(manager, "east", 400, 200, ["middle"]);
    const asker = with_rts2_sight()(spawn_sharer(manager, 20, 0, 1));
    const listener = with_rts2_sight()(spawn_sharer(manager, 560, 6, 1));
    learn_room(asker, "west");
    learn_room(listener, "east");
    // Each knows only her own room: they can't see each other, so nobody hears anybody.
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
    // The listener has explored the west room, but the asker has never been to the east one: still not heard.
    learn_room(listener, "west");
    run_share_listen_round(manager, 11);
    equal(is_sharing(asker), false);
    // Once the asker knows the east room too, they see each other across the rooms, hear each other and agree.
    learn_room(asker, "east");
    run_share_listen_round(manager, 12);
    equal(is_sharing(asker), true);
    // The unit only changes hands once both stand in the same room.
    asker.components.location!.x.set(420);
    run_share_trades(manager, 13, 1);
    equal(asker.components.mana!.sun, 1);
    equal(listener.components.mana!.sun, 5);
});

test("a_teammate_past_the_hearing_range_is_not_heard_even_when_both_know_both_rooms", () => {
    const manager = empty_manager();
    spawn_room(manager, "west", 0, 200, ["east"]);
    spawn_room(manager, "east", 800, 200, ["west"]);
    const asker = with_rts2_sight()(spawn_sharer(manager, 20, 0, 1));
    const listener = with_rts2_sight()(spawn_sharer(manager, 980, 6, 1));
    for (const worker of [asker, listener]) {
        learn_room(worker, "west");
        learn_room(worker, "east");
    }
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
});

test("a_good_she_cannot_use_counts_at_half_when_she_trades_it", () => {
    const manager = empty_manager();
    const water_knob: desire_knob_type = { resource_id: "water", importance: 20, too_little: 2, enough: 6 };
    const worker = spawn_sharer(manager, 0, 0, 1, "P1", [sun_knob, water_knob]);
    // Sun feeds one of her needs; water feeds none, and she knows no recipe that turns it into something that does.
    equal(trade_priority_factor(worker, "sun"), 1);
    equal(trade_priority_factor(worker, "water"), 0.5);
    equal(wish_urgency(worker, "sun"), 20);
    equal(wish_urgency(worker, "water"), 10);
    // Once she knows how to press juice (fruit and water), water feeds her thirst and counts in full.
    worker.components.rts2_skills = { skills: ["press_juice"] } as never;
    equal(trade_priority_factor(worker, "water"), 1);
    equal(wish_urgency(worker, "water"), 20);
});

test("deal_is_cancelled_when_it_expires", () => {
    const manager = empty_manager();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 250, 6, 1);
    run_share_listen_round(manager, 10);
    run_share_trades(manager, 10 + share_deal_lifetime_ticks);
    equal(is_sharing(asker), false);
    equal(is_sharing(listener), false);
    equal(asker.components.mana!.sun, 0);
});

test("deal_is_cancelled_when_a_partner_dies", () => {
    const manager = empty_manager();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 250, 6, 1);
    run_share_listen_round(manager, 10);
    asker.components.hp!.current = 0;
    run_share_trades(manager, 11);
    equal(is_sharing(asker), false);
    equal(is_sharing(listener), false);
    equal(listener.components.mana!.sun, 6);
});

test("child_keeps_parent_generosity_when_inheriting", () => {
    const manager = empty_manager();
    const parent = spawn_sharer(manager, 0, 0, 1.7);
    equal(inherit_generosity(test_rng(), parent, 1), 1.7);
});

function descend(child: entity_type, ancestors: entity_type[]): void {
    pipe(
        child,
        with_rts2_lineage({
            born_tick: 0,
            parent_id: ancestors[0]?.id ?? null,
            generation: ancestors.length,
            ancestor_ids: ancestors.map((a) => a.id),
        }),
    );
}

test("a_handover_writes_what_the_unit_is_worth_to_each_side_in_their_books", () => {
    const manager = manager_with_room();
    // Strangers who start at 20 trust in anyone (their naiveness).
    const asker = spawn_sharer(manager, 0, 0, 1, "P1", [sun_knob], 20);
    const listener = spawn_sharer(manager, 50, 6, 1, "P1", [sun_knob], 20);
    asker.components.share_state!.gratitude = 0.2;
    run_share_listen_round(manager, 10);
    // Read just before the unit moves: what giving it costs her, and what it is worth to him.
    const cost = giving_cost(listener, "sun", 11);
    const worth = receiving_worth(asker, "sun", 11);
    run_share_trades(manager, 11, 1);
    // The giver writes her cost in "gave"; the receiver writes half its worth to her, plus her 20% gratitude, in "got".
    // Books are kept to the hundredth.
    equal(Math.abs(bottom_line_with(listener, asker.id) + cost) < 0.01, true);
    equal(Math.abs(bottom_line_with(asker, listener.id) - worth * 0.5 * 1.2) < 0.01, true);
    // Both trusts grew with what they traded.
    equal(trust_in(listener, asker.id) > 20, true);
});

test("each_side_writes_the_price_the_ledger_shows_for_her", () => {
    const manager = empty_manager();
    const giver = spawn_sharer(manager, 0, 5, 0.5, "P1", [dear_sun_knob]);
    const receiver = spawn_sharer(manager, 10, 0, 2);
    // The giver writes what she keeps her last-but-one sun at, the receiver what she asks for her next. Generosity plays no part.
    equal(giving_cost(giver, "sun", 0), keep_price(giver, "sun", 4));
    equal(receiving_worth(receiver, "sun", 0), request_price(receiver, "sun", 0));
});

test("a_stranger_gives_a_unit_worth_up_to_her_credit_and_not_more", () => {
    const manager = manager_with_room();
    // Her 5th sun costs her 4.50: more than a stranger's credit of 4, so a wary worker (naiveness 0) keeps it.
    const asker = spawn_sharer(manager, 0, 0, 1);
    spawn_sharer(manager, 50, 5, 1, "P1", [dear_sun_knob], 0);
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
    // A naive one (naiveness 4) trusts a stranger with 4 + 4 = 8, enough for it.
    const naive = spawn_sharer(manager, 60, 5, 1, "P1", [dear_sun_knob], 4);
    run_share_listen_round(manager, 25);
    equal(is_sharing(asker), true);
    equal(share_partner_id(asker), naive.id);
});

test("a_listener_turns_down_an_asker_she_trusts_little", () => {
    const manager = manager_with_room();
    const asker = spawn_sharer(manager, 0, 0, 1);
    // A wary listener (naiveness 0) who never traded with him trusts him only with the starting credit of 4, less than this sun costs her (4.50).
    const listener = spawn_sharer(manager, 50, 5, 1, "P1", [dear_sun_knob], 0);
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
    // Once he has given her more than that unit costs her, her bottom line with him covers it, and she gives.
    listener.components.share_state!.books = { [asker.id]: { gave: 0, got: giving_cost(listener, "sun", 25) + 1 } };
    run_share_listen_round(manager, 25);
    equal(is_sharing(asker), true);
});


test("trust_in_a_mother_does_not_cover_her_child", () => {
    const manager = empty_manager();
    const mother = spawn_sharer(manager, 5000, 6, 1);
    const asker = spawn_sharer(manager, 0, 0, 1);
    descend(asker, [mother]);
    // A wary giver (naiveness 0) has a big bottom line with the mother, but it does not carry over to the child.
    // Her 4th sun costs her 5.37, more than a stranger's credit of 4.
    const listener = spawn_sharer(manager, 50, 4, 0.5, "P1", [dear_sun_knob], 0);
    listener.components.share_state!.books = { [mother.id]: { gave: 0, got: 900 } };
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), false);
});

test("a_spare_unit_costs_nothing_so_even_a_wary_stranger_gives_it", () => {
    const manager = manager_with_room();
    // She holds 10 sun, past her enough of 6, and has never traded with the asker.
    // A spare unit is worth 0 to her, so it fits in any credit, even a wary worker's (naiveness 0).
    // This is how a first trade happens at all, and trust starts to grow from it.
    const asker = spawn_sharer(manager, 0, 0, 1);
    spawn_sharer(manager, 50, 10, 1, "P1", [sun_knob], 0);
    run_share_listen_round(manager, 10);
    equal(is_sharing(asker), true);
});


test("a_handover_records_each_side_s_priority_in_the_stats", () => {
    const manager = manager_with_room();
    const asker = spawn_sharer(manager, 0, 1, 1);
    const listener = spawn_sharer(manager, 50, 4, 1);
    run_share_listen_round(manager, 10);
    run_share_trades(manager, 11, 1);
    // Stats use the want curve (too little 2, enough 6): the asker's unit at 1 held, the listener's at 3 left.
    equal(asker.components.rts2_stats!.trades_in, 1);
    equal(Math.abs(asker.components.rts2_stats!.trades_in_weight - desire_knob_hunger(sun_knob, 1)) < 1e-9, true);
    equal(listener.components.rts2_stats!.trades_out, 1);
    equal(Math.abs(listener.components.rts2_stats!.trades_out_weight - desire_knob_hunger(sun_knob, 3)) < 1e-9, true);
});


test("giving_cost_counts_raw_priority_and_every_ingredient_below_a_crafted_one", () => {
    const manager = empty_manager();
    const knobs: desire_knob_type[] = [
        { resource_id: "sun", importance: 20, too_little: 2, enough: 6 },
        { resource_id: "water", importance: 8, too_little: 0, enough: 2 },
        { resource_id: "heat", importance: 12, too_little: 0, enough: 2 },
        { resource_id: "hot_water", importance: 99, too_little: 0, enough: 2 },
        { resource_id: "coffee", importance: 15, too_little: 0, enough: 2 },
        { resource_id: "mug", importance: 13, too_little: 0, enough: 2 },
    ];
    const worker = spawn_sharer(manager, 0, 0, 1, "P1", knobs);
    // Raw: its own priority.
    equal(priority_worth(worker, "sun"), 20);
    // Tier 2: water + heat, its own priority of 99 is ignored.
    equal(priority_worth(worker, "hot_water"), 20);
    // Tier 3: hot water (20) + coffee (15) + mug (13).
    equal(priority_worth(worker, "coffee_beverage"), 48);
    equal(share_giving_cost(worker, "sun"), 2);
    // A resource she has no knob for still costs the minimum.
    equal(share_giving_cost(worker, "salt"), 1);
});

test("she_never_hands_a_good_straight_back_to_the_worker_who_gave_it", () => {
    const manager = empty_manager();
    const asker = spawn_sharer(manager, 0, 0, 1);
    const listener = spawn_sharer(manager, 50, 6, 1);
    asker.components.share_state!.wishes = wishlist_for(asker);
    equal(offer_for(listener, asker, 10)?.resource_id, "sun");
    // He gave her a sun an hour ago: she won't give sun back to him for 8 hours.
    write_ledger_line(listener, { tick: 10 - rts2_hours_to_ticks(1), partner_id: asker.id, resource_id: "sun", side: "in" });
    equal(offer_for(listener, asker, 10), null);
    equal(offer_for(listener, asker, rts2_hours_to_ticks(9))?.resource_id, "sun");
});

test("a_harvester_gives_leaves_to_a_middleman_who_passes_them_to_a_user_and_not_to_another_middleman", () => {
    const manager = empty_manager();
    // Nobody here can brew tea, so nobody has an inner price for leaf.
    const leaf_knob: desire_knob_type = { resource_id: "leaf", importance: 5, too_little: 2, enough: 6 };
    const tea_maker_ask = { price: 4, tick: 0, user: true };
    // Worker 1 has heard a tea maker ask 4 for a leaf, so she asks half of it: 2.
    const middleman = spawn_sharer(manager, 0, 0, 1, "P1", [sun_knob, leaf_knob]);
    middleman.components.share_state!.heard = { leaf: { 99: tea_maker_ask } };
    middleman.components.share_state!.wishes = wishlist_for(middleman);
    equal(request_price(middleman, "leaf", 0), 4 * share_middleman_request_share);
    // The harvester has never heard the tea maker: any ask above 0 clears her price, so she gives worker 1 a leaf.
    const harvester = spawn_sharer(manager, 50, 0, 1, "P1", [sun_knob, leaf_knob]);
    harvester.components.mana!.leaf = 5;
    equal(offer_for(harvester, middleman, 0)?.resource_id, "leaf");
    // Holding a leaf, worker 1 meets another middleman asking 2: below the 4 she has heard, so the leaf stays with her.
    middleman.components.mana!.leaf = 1;
    const other = spawn_sharer(manager, 80, 0, 1, "P1", [sun_knob, leaf_knob]);
    other.components.share_state!.heard = { leaf: { 99: tea_maker_ask } };
    other.components.share_state!.wishes = wishlist_for(other);
    equal(offer_for(middleman, other, 0), null);
});

test("a_good_she_can_neither_make_nor_use_moves_only_above_the_market_price", () => {
    const manager = empty_manager();
    // She holds pearls: no need of hers consumes them and she knows no recipe for them, so she has no inner price.
    const holder = spawn_sharer(manager, 0, 0, 1);
    holder.components.mana!.pearl = 3;
    equal(has_inner_price(holder, "pearl"), false);
    // With nothing heard, any ask above 0 is enough.
    equal(ask_is_enough(holder, "pearl", 0, 3), false);
    equal(ask_is_enough(holder, "pearl", 0.1, 3), true);
    // Once she has heard a single user ask 10 for one, an ask has to reach 10: his own ask clears it.
    holder.components.share_state!.heard = { pearl: { 99: { price: 10, tick: 0, user: true } } };
    equal(ask_is_enough(holder, "pearl", 9.9, 3), false);
    equal(ask_is_enough(holder, "pearl", 10, 3), true);
    // The market price is the middle of the asks heard, not the highest: asks of 2, 4 and 12 put it at 4.
    holder.components.share_state!.heard = {
        pearl: { 97: { price: 2, tick: 0, user: true }, 98: { price: 4, tick: 0, user: true }, 99: { price: 12, tick: 0, user: true } },
    };
    equal(ask_is_enough(holder, "pearl", 3, 3), false);
    equal(ask_is_enough(holder, "pearl", 4, 3), true);
});

test("a_unit_moves_only_to_an_ask_of_at_least_one_and_a_fifth_times_her_keep_price", () => {
    const manager = empty_manager();
    // She holds 3 sun on the plain sun knob: her 3rd sun is kept at about 2.06.
    const listener = spawn_sharer(manager, 50, 3, 1);
    const keep = keep_price(listener, "sun", 2);
    // An asker holding 2 on a knob of importance 22 asks more than her keep price, but under 1.2 times it: she keeps it.
    const close = spawn_sharer(manager, 0, 2, 1, "P1", [{ resource_id: "sun", importance: 22, too_little: 2, enough: 6 }]);
    close.components.share_state!.wishes = wishlist_for(close);
    const close_ask = request_price(close, "sun", 2);
    equal(close_ask > keep && close_ask < keep * share_trade_gap, true);
    equal(offer_for(listener, close, 0), null);
    // At importance 25 he asks past 1.2 times it, so she offers.
    const keen = spawn_sharer(manager, 10, 2, 1, "P1", [{ resource_id: "sun", importance: 25, too_little: 2, enough: 6 }]);
    keen.components.share_state!.wishes = wishlist_for(keen);
    equal(request_price(keen, "sun", 2) >= keep * share_trade_gap, true);
    equal(offer_for(listener, keen, 0)?.resource_id, "sun");
});
