import { test } from "node:test";
import { equal } from "node:assert/strict";
import { marketv2 } from "../../../11_market/v2";
import type { market_operation_type } from "../../../11_market/v2";
import {
  range_natural_1_to_100,
  range_natural_1_to_1000,
  range_rational_1_to_1000,
} from "../../../03_helpers/ranges/v2";

const club_ledger = "club_ledger";
const friends_book = "friends_book";
const street = "street";
const alley = "alley";
const coffee = "coffee";
const mug = "mug";
const sun = "sun";
const sassy = "sassy";
const breeze = "breeze";
const tea = "tea";
const fun = "fun";
const worker = "worker";
const shop = "shop";
const shop_b = "shop_b";

function pending_listing(market_id: string, resource_id: string, price: number, offerer_actor_id: string, emitted_at: number = 0): market_operation_type {
    return {
        market_id,
        resource_id,
        price: range_rational_1_to_1000(price),
        offerer_actor_id,
        status: "pending",
        counterpart_actor_id: null,
        emitted_at,
        consumated_at: null,
        expired_at: null,
    };
}

function filled_sale(
    market_id: string,
    resource_id: string,
    price: number,
    offerer_actor_id: string,
    counterpart_actor_id: string,
    consumated_tick: number,
): market_operation_type {
    return {
        market_id,
        resource_id,
        price: range_rational_1_to_1000(price),
        offerer_actor_id,
        status: "consumated",
        counterpart_actor_id,
        emitted_at: consumated_tick - 1,
        consumated_at: consumated_tick,
        expired_at: null,
    };
}

function expired_listing(
    market_id: string,
    resource_id: string,
    price: number,
    offerer_actor_id: string,
    expired_tick: number,
): market_operation_type {
    return {
        market_id,
        resource_id,
        price: range_rational_1_to_1000(price),
        offerer_actor_id,
        status: "expired",
        counterpart_actor_id: null,
        emitted_at: expired_tick - 1,
        consumated_at: null,
        expired_at: expired_tick,
    };
}

test("[market credit score calculator] returns accurate actor market score for both actors when evaluating a consummated operation", () => {
    const history = [filled_sale(club_ledger, coffee, 10, shop, worker, 1)];
    const shop_credit = marketv2.calculators.actor_credit.read(shop, club_ledger, history);
    equal(shop_credit, 10, "shop credit is 10 because the consummated sale paid the offerer");
    const worker_credit = marketv2.calculators.actor_credit.read(worker, club_ledger, history);
    equal(worker_credit, -10, "worker credit is minus 10 because the consummated sale charged the counterpart");
});

test("[market credit score calculator] returns zero credits for actor when evaluating markets without consummated operations", () => {
    const history = [
        pending_listing(club_ledger, coffee, 10, shop),
        filled_sale(friends_book, coffee, 8, shop, worker, 1),
    ];
    const shop_club_credit = marketv2.calculators.actor_credit.read(shop, club_ledger, history);
    equal(shop_club_credit, 0, "shop club credit is 0 because the club listing is still open");
    const shop_friends_credit = marketv2.calculators.actor_credit.read(shop, friends_book, history);
    equal(shop_friends_credit, 8, "shop friends credit is 8 because the friends sale is consummated");
});

test("[market credit score calculator] returns unchanged credits for both actors when evaluating an expired operation", () => {
    const history = [
        filled_sale(club_ledger, coffee, 10, shop, worker, 1),
        expired_listing(club_ledger, coffee, 9, shop, 2),
    ];
    const shop_credit = marketv2.calculators.actor_credit.read(shop, club_ledger, history);
    equal(shop_credit, 10, "shop credit is 10 because the expired listing never paid");
    const worker_credit = marketv2.calculators.actor_credit.read(worker, club_ledger, history);
    equal(worker_credit, -10, "worker credit is minus 10 because the expired listing never charged");
});

test("[market perceived wealth calculator] returns credit score that reflects the evaluated historic average for a defined length", () => {
    const history = [
        filled_sale(club_ledger, coffee, 10, shop, worker, 1),
        filled_sale(club_ledger, coffee, 10, shop, worker, 2),
        filled_sale(club_ledger, sun, 10, shop, worker, 3),
    ];
    const felt_two = marketv2.calculators.actor_perceived_wealth.read(shop, club_ledger, history, range_natural_1_to_1000(2));
    equal(felt_two, 25, "felt wealth is 25 because the last two running credits are 20 and 30");
    const felt_one = marketv2.calculators.actor_perceived_wealth.read(shop, club_ledger, history, range_natural_1_to_1000(1));
    equal(felt_one, 30, "felt wealth is 30 because the memory holds one running credit of 30");
    const felt_none = marketv2.calculators.actor_perceived_wealth.read(shop, friends_book, history, range_natural_1_to_1000(2));
    equal(felt_none, 0, "felt wealth is 0 because there are no fills on friends");
});

test("[resource price consolidation calculator] returns low score when evaluating a resource with no operations", () => {
    const consolidation = marketv2.calculators.resource_price_consolidation.read(coffee, club_ledger, [], range_natural_1_to_100(10), range_natural_1_to_100(50));
    equal(consolidation.value, 1, "consolidation is 1 because the book holds no operations");
});

test("[resource price consolidation calculator] returns high score when evaluating multiple operations where all operations have the same price", () => {
    const history = [
        filled_sale(club_ledger, coffee, 10, shop, worker, 1),
        filled_sale(club_ledger, coffee, 10, shop, worker, 2),
    ];
    const consolidation = marketv2.calculators.resource_price_consolidation.read(coffee, club_ledger, history, range_natural_1_to_100(10), range_natural_1_to_100(2));
    equal(consolidation.value, 100, "consolidation is 100 because the memory is full of one price");
});

test("[resource price consolidation calculator] returns half score when evaluating one operation in a memory of 50", () => {
    const history = [filled_sale(club_ledger, coffee, 10, shop, worker, 1)];
    const consolidation = marketv2.calculators.resource_price_consolidation.read(coffee, club_ledger, history, range_natural_1_to_100(10), range_natural_1_to_100(50));
    equal(consolidation.value, 75, "consolidation is 75 because the natural score floors one operation filling a memory of 50");
});

test("[market credit conversion rates calculator] returns rate when markets have consolidated operations with overlapping resources", () => {
    const history = [
        filled_sale(club_ledger, coffee, 3, shop, worker, 1),
        filled_sale(friends_book, coffee, 5, shop_b, worker, 2),
        filled_sale(club_ledger, mug, 2, shop, worker, 3),
        filled_sale(friends_book, mug, 8, shop_b, worker, 4),
        filled_sale(club_ledger, sun, 4, shop, worker, 5),
        filled_sale(friends_book, sassy, 1, shop_b, worker, 6),
        pending_listing(club_ledger, tea, 4, shop),
        pending_listing(friends_book, fun, 2, shop_b),
    ];
    const rates = marketv2.calculators.credit_exchange_rates.read(history, range_natural_1_to_1000(8), [club_ledger, friends_book]);
    const club_to_friends = marketv2.calculators.credit_exchange_rate.read(rates, club_ledger, friends_book);
    equal(club_to_friends === null, false, "club to friends rate exists");
    if (club_to_friends === null) {
        return;
    }
    equal(club_to_friends.value, 2.83, "club to friends rate is 2.83 because the rational floors seventeen over six to two places");
    const friends_to_club = marketv2.calculators.credit_exchange_rate.read(rates, friends_book, club_ledger);
    equal(friends_to_club === null, false, "friends to club rate exists");
    if (friends_to_club === null) {
        return;
    }
    equal(friends_to_club.value, 1, "friends to club rate clamps to 1 because the inverse stalls average below the minimum");
});

test("[market credit conversion rates calculator] returns no rate when evaluating an isolated book", () => {
    const history = [
        filled_sale(club_ledger, coffee, 3, shop, worker, 1),
        filled_sale(friends_book, coffee, 5, shop_b, worker, 2),
        filled_sale(street, coffee, 6, shop, worker, 7),
        filled_sale(alley, breeze, 10, shop_b, worker, 8),
        pending_listing(club_ledger, tea, 4, shop),
    ];
    const rates = marketv2.calculators.credit_exchange_rates.read(history, range_natural_1_to_1000(8), [club_ledger, friends_book, street, alley]);
    const club_to_street = marketv2.calculators.credit_exchange_rate.read(rates, club_ledger, street);
    equal(club_to_street === null, false, "club to street rate exists");
    if (club_to_street === null) {
        return;
    }
    equal(club_to_street.value, 2, "club to street rate is 2 because street coffee doubles club coffee");
    const friends_to_street = marketv2.calculators.credit_exchange_rate.read(rates, friends_book, street);
    equal(friends_to_street === null, false, "friends to street rate exists");
    if (friends_to_street === null) {
        return;
    }
    equal(friends_to_street.value, 1.2, "friends to street rate is 1.2 because street coffee tops friends coffee");
    const club_to_alley = marketv2.calculators.credit_exchange_rate.read(rates, club_ledger, alley);
    equal(club_to_alley, null, "club to alley rate is null because alley shares no filled resource");
});

test("[market credit conversion rates calculator] returns no rate when markets only share expired operations", () => {
    const history = [
        expired_listing(club_ledger, coffee, 9, shop, 2),
        filled_sale(friends_book, coffee, 5, shop_b, worker, 3),
    ];
    const rates = marketv2.calculators.credit_exchange_rates.read(history, range_natural_1_to_1000(8), [club_ledger, friends_book]);
    const club_to_friends = marketv2.calculators.credit_exchange_rate.read(rates, club_ledger, friends_book);
    equal(club_to_friends, null, "club to friends rate is null because the club coffee expired before any fill");
});