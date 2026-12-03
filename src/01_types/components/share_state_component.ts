import type { share_deal_type, share_ledger_line_type, share_mode_type, share_offer_type, share_wish_type } from "../rts2/share";

// What she gave one worker and what she got from him, her whole life, in worth.
// gave: what giving each unit cost her. got: what each unit she received was worth to her, plus her gratitude.
export type share_book_type = { gave: number; got: number };

// A worker's side of the sharing protocol.
// wishes: her top wishes, rewritten each round while she is in normal mode, frozen while sharing.
// offers: signals listeners sent her this round; she accepts at most one.
// deal: the accepted offer while she is sharing, null otherwise.
// given / received: units she has handed over or been handed in finished trades, her whole life.
// starting_trust: her naiveness, the trust she gives a worker she has not traded with yet, in worth.
// books: her trade books with each worker she has traded with, keyed by that worker's id, in worth (see share_book_type).
//   Her trust in a worker grows with how much the two have traded (see trust_in); her bottom line with him is got - gave.
//   A child starts with a copy of her mother's books at birth; after that the two change apart. Older saves lack it.
// gratitude: the extra share she writes on what she receives (0.2 writes 20% more in "got"). Older saves lack it.
// heard: the last price each worker she heard asked for each good, when, and whether that worker uses the good herself
//   (user false: a middleman's ask; missing in older lines counts as a user). Older saves lack it.
export type share_state_component_type = {
    mode: share_mode_type;
    wishes: share_wish_type[];
    offers: share_offer_type[];
    deal: share_deal_type | null;
    given: number;
    received: number;
    starting_trust: number;
    books?: Record<number, share_book_type>;
    gratitude?: number;
    heard?: Partial<Record<string, Record<number, { price: number; tick: number; user?: boolean }>>>;
    // ledger: her finished handovers, oldest first, at most share_ledger_max_lines. Older saves lack it.
    ledger?: share_ledger_line_type[];
};
