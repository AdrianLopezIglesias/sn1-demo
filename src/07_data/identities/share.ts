// The wishlist is her full list of needs: every resource she holds less than enough of, the most urgent first.
// There is no size cap and no urgency floor, so even a faint need is said out loud and can start a trade.

// A worker hears the wishes of the workers on her team who stand in the same room as her, at any time of day.
// She also hears a teammate in another room within this many pixels, when each of them knows the room the other stands in.
export const share_hearing_range = 700;

// While the gathering is on, once every this many ticks: workers rewrite their wishlists, listeners send offers, askers accept one.
export const share_listen_every_ticks = 60;
// The rest of the day, once every this many ticks.
export const share_listen_every_ticks_apart = share_listen_every_ticks * 5;

// Once two partners meet, they keep trading in the same tick while either still gives, both ways,
// up to this many units in one meeting, the deal's own unit included. At 1, a meeting moves only the deal's unit.
export const share_batch_max_units = 30;

// An accepted deal waits this many ticks for the partners to meet, then it is cancelled.
export const share_deal_lifetime_ticks = 1200;

// The handover happens as soon as the two partners stand in the same room (any chamber of the board, rooms and pipes alike).
// The meet point is picked inside a room, so walking to it always brings them together in one.
// This range is still how close a partner counts as "here" for mating, and each walker stops within half of it from the meet point.
export const share_meet_range = 200;

// How sharp the urgency curve is when workers judge who needs a unit more.
// Between "too little" and "enough", urgency = importance * gap ^ sensitivity,
// where gap runs from 1 (at too little) down to 0 (at enough).
// At 1 the curve is a straight line: holding 7 or 8 of 15 sun feels almost the same, so weights under 1 block the gift.
// At 2 the curve bends: the poorer worker's need grows fast and the richer one's loss shrinks fast,
// so a real gap in holdings wins the gift while near-equal holdings still do not trade.
export const share_curve_sensitivity = 2;

// A worker's trust in another worker always stays inside this range.
// Trust is held per worker, not per family: each one earns it on her own.
// She weighs an asker's urgency by half her generosity plus half her trust in the asker (trust / max).
// Full generosity and full trust make a weight of 1: she gives a best friend anything the friend needs more than she does.
// The weight never goes above 1. Above it, two best friends would hand the same unit back and forth forever:
// she gives when weight * asker_need > her_loss, and he gives it back when weight * her_loss > asker_need.
export const share_trust_range = { min: 0, max: 1000 } as const;

// When she trades a good she cannot use (no need consumes it, and no recipe she knows turns it into one that does),
// its priority counts this much: how badly she asks for it, how much giving it away costs her, and what it reads in her ledger.
// Only for trading; gathering and eating still see its full priority.
export const share_unusable_priority_factor = 0.5;

// A worker's trade ledger keeps her last this many handovers; older lines drop off the front.
export const share_ledger_max_lines = 2000;

// Every worker she has not traded with yet sits at this trust in her eyes.
export const share_starting_trust = 0;

// Every finished trade raises trust on both sides by this much,
// plus what the unit was worth to the receiver, or minus what it was worth to the giver.
// A giver only gives when her loss is below the asker's need, and needs stay under about 30,
// so with 30 a trade is always good for both sides' trust.
// The whole change is scaled by how far the worker still is from full trust,
// so trust climbs fast between strangers and slows down as it nears the maximum, never quite reaching it.
export const share_trade_trust_bonus = 3;

// A unit she gives away always costs her at least its worth, even when she holds more than enough.
// Without it a spare unit costs 0, and any asker with any weight at all beats 0.
// With it, the asker's weighed urgency has to clear this bar, so a stingy stranger keeps even spare units.
// It only makes giving harder, so a gift still never bounces back.
// Worth is counted in her own priorities: a raw resource is worth its priority,
// a crafted one the priorities of all its ingredients, all the way down (see rts2_share_cost).
// The bar is that worth times this, so cheap raw things go easily and cakes and remedies rarely.
// Sun at priority 20 costs 2; a cake (about 70 in ingredients) costs 7.
export const share_giving_cost_per_priority = 0.1;

// The bar never drops below this, so even a resource she does not care about is not given for nothing.
export const share_giving_cost_minimum = 1;

// ---------- the keep line (calculate_share_score) ----------
// A giver keeps a line of units she will not go below for one asker and one item, and gives only above it.
// Her level picks the line: level = trust level + generosity shift - worth penalty.
//   below 1: never gives          1 -> 2: half of too little -> a quarter of too little
//   2 -> 3: a quarter of too little -> 1 (keeps her last)        3 -> 4: 1 -> 0 (gives even her last)
// Trust and generosity together never drop her below 1; only the worth penalty can.
// Generosity and trust are read on a 0-100 scale here (generosity gene * 100, trust / 10).

// Trust level: 1 at trust 0, plus one level per this many trust points.
// So low trust (0-40) sits at levels 1-2, mid (40-80) at 2-3, a partner (80-100) at 3-3.5.
export const share_trust_points_per_level = 40;

// Generosity shift: -1 at generosity 0, 0 at 50 (normal), +2 at 100 (Mother Teresa), straight lines in between.
export const share_generosity_shift = { at_zero: -1, at_normal: 0, at_full: 2 } as const;

// Worth penalty: items worth up to this cost no level; above it, one level per share_worth_per_level of worth.
// Sun (20) costs none, a sassy (90) one level, a remedy (258) about 3.4.
export const share_cheap_worth = 20;
export const share_worth_per_level = 70;

// ---------- picking for trade ----------
// A worker also picks what the teammates she can hear are asking for (their share wishes), so she has it to give.
// Each wished good is worth the asker's urgency times this to her: below her own needs, above her comfort.
export const trade_pick_priority_factor = 0.5;

// ---------- price trust ----------
// Trust is counted in worth. She gives a unit when her trust in the asker covers what giving it costs her,
// and her trust drops by that cost. The receiver's trust in her grows by what the unit is worth to the receiver, plus her gratitude.
// A good she uses (she consumes it, or it goes into something she consumes through a recipe she knows)
// is worth her own price mixed with what she has heard others ask for it.
// A good she doesn't use (one she makes for others, or one she just holds) has no importance of her own:
// she picks it at what she has heard it is worth (see market_price), and gives it away or asks for it at 70% of that.

// How much the market counts in her price: own × (1 - this) + average ask × this. Only once she has heard an ask.
export const share_market_weight = 0.5;

// What she has heard a good is worth is the average of this many asks: the highest, one per worker, users only.
// So when the workers who need it most price it high, that is its price.
export const share_market_top_asks = 3;

// An ask she has heard (a pricing point) is forgotten after this many hours.
export const share_ask_memory_hours = 8;

// She asks for a good she doesn't use at this share of what she has heard it is worth, to pass it on later at a profit.
// At 0.5, she hears a tea maker ask N for a leaf and asks N/2 for one herself; a harvester who has heard no user gives it to her.
// Below 1, two middlemen never pass the same good back and forth: her ask is below the users' asks the holder has heard.
export const share_middleman_request_share = 0.5;

// A good she doesn't use costs her this share of what she has heard it is worth to give away (she sells it at 70%),
// while she picks it at the full heard price (see middleman_wants).
export const share_middleman_sell_share = 0.7;

// She writes a unit she receives in her books at this share of what it is worth to her at that moment.
// At 0.5, a unit worth 10 to her counts as 5 in "got", so pairs no longer both come out ahead on every trade.
export const share_got_worth_share = 0.5;

// A unit of a good she has an inner price for (she consumes it, crafts with it, or makes it) moves when the asker
// asks at least this many times that price (see ask_is_enough). At 1.2, a unit she keeps at 10 needs an ask of 12 or more.
// A good she can neither make nor use has no inner price: it moves to an ask at or above the market price she has heard,
// the middle of the asks heard from workers who need it (see median_heard_price).
// A unit never goes for an ask of 0. Within share_no_return_hours it never goes straight back to the worker who gave it.
export const share_trade_gap = 1.2;

// She never gives a good back to the worker who gave it to her within this many hours.
export const share_no_return_hours = 8;

// She asks for a good she doesn't use only while she holds fewer than this.
export const share_middleman_stack = 2;

// A good she can make but doesn't use is a little business: she keeps up to this many made, to give to those who ask.
// Her first one is worth what she has heard it is worth; each one after is worth less (see business_needs).
export const share_business_stock = 3;

// ---------- the bottom line ----------
// Each worker keeps books with every partner: what she gave him and what she got from him, in worth.
// Her bottom line with him is got - gave: below 0, he owes her.
// Her trust in him is how far below 0 she lets that bottom line go: her naiveness plus her credit with him.
// She gives a unit when, after giving it, her bottom line stays at or above -trust.
//
// Her credit grows in steps with how much the two have traded, both ways (gave + got):
//   score_credit_level = 0 below share_credit_first_volume, then +1 each time the volume grows share_credit_volume_growth-fold (log10)
//   credit_level       = share_credit_start × 2 ^ score_credit_level (pow2)
// With 4, 10 and 10: under 10 traded, credit 4; from 10, 8; from 100, 16; from 1000, 32; from 10000, 64.
// Prices (median, one unit): T1 about 1, T2 about 5, T3 about 25, T4 about 300.
// At credit 4, to give a stranger something that costs her 6, she must already have got 2 more from him than she gave him.
export const share_credit_start = 4;
export const share_credit_first_volume = 10;
export const share_credit_volume_growth = 10;
