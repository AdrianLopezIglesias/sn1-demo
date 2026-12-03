import {
    share_cheap_worth,
    share_curve_sensitivity,
    share_generosity_shift,
    share_trust_points_per_level,
    share_trust_range,
    share_worth_per_level,
} from "../../07_data/identities/share";

// The whole "would she give this one unit?" decision, from plain numbers only, so it can be tweaked and tabled fast.
// The game calls it in offer_for (rts2_share.ts); scripts/share_table.ts prints grids from it.
// The score is how many units she would still hold above her keep line after giving: above 0 she gives, 0 or below she does not.
export type share_score_input_type = {
    // The giver: how many she holds, her knob for the item, her generosity gene (0 to 1),
    // her trust in the asker (share_trust_range, 0 to 1000) and what one unit is worth to her (see priority_worth).
    giver_holds: number;
    giver_too_little: number;
    giver_enough: number;
    giver_generosity: number;
    giver_trust_in_asker: number;
    item_worth: number;
    // The asker: how many she holds and her enough for the item.
    asker_holds: number;
    asker_enough: number;
};

// How badly one more unit is wanted while holding `held`, as sharing sees it:
// full importance at or under too little, falling along the squared gap to 0 at enough.
// Used for the wishlist: which wishes she says out loud, most urgent first.
export function share_urgency(importance: number, too_little: number, enough: number, held: number): number {
    if (importance <= 0) return 0;
    if (held >= enough) return 0;
    const gap = held <= too_little ? 1 : (enough - held) / (enough - too_little);
    return importance * Math.pow(gap, share_curve_sensitivity);
}

function clamp_unit(value: number): number {
    return Math.min(1, Math.max(0, value));
}

// How much a listener weighs an asker's urgency: half her generosity plus half her trust, each kept between 0 and 1.
// Kept for share_rule; calculate_share_score uses the keep line instead.
export function share_weight(generosity: number, trust_share: number): number {
    return (clamp_unit(generosity) + clamp_unit(trust_share)) / 2;
}

// Her trust level: 1 at trust 0, one more per share_trust_points_per_level (on the 0-100 scale).
export function share_trust_level(trust_0_to_100: number): number {
    return 1 + trust_0_to_100 / share_trust_points_per_level;
}

// Her generosity shift: -1 at 0, 0 at 50, +2 at 100, straight lines in between.
export function share_generosity_level_shift(generosity_0_to_100: number): number {
    const g = Math.min(100, Math.max(0, generosity_0_to_100));
    if (g <= 50) {
        return share_generosity_shift.at_zero + (share_generosity_shift.at_normal - share_generosity_shift.at_zero) * (g / 50);
    }
    return share_generosity_shift.at_normal + (share_generosity_shift.at_full - share_generosity_shift.at_normal) * ((g - 50) / 50);
}

// How many levels an item's worth costs: none up to share_cheap_worth, then one per share_worth_per_level.
export function share_worth_penalty(item_worth: number): number {
    return Math.max(0, (item_worth - share_cheap_worth) / share_worth_per_level);
}

// The units she keeps at a level, for her knob. Infinity below level 1: she never gives.
export function share_keep_line(level: number, too_little: number, _enough: number): number {
    if (level < 1) return Number.POSITIVE_INFINITY;
    // The bottom rung is reachable: a stranger keeps half of her too little and gives the rest.
    const half = too_little / 2;
    const quarter = too_little / 4;
    const points: readonly number[] = [half, quarter, 1, 0, 0];
    const step = Math.min(4, level - 1);
    const index = Math.floor(step);
    if (index >= 4) return 0;
    const from = points[index]!;
    const to = points[index + 1]!;
    return from + (to - from) * (step - index);
}

// Her level for this asker and item: trust level + generosity shift - worth penalty.
// Trust and generosity together never put her below rung 1, so even a stingy stranger can make a first cheap gift
// and trust can start to grow. Only an item's worth can push her below 1, so costly things stay hard to give.
export function share_level(generosity: number, trust_in_asker: number, item_worth: number): number {
    const generosity_0_to_100 = generosity * 100;
    const trust_0_to_100 = (trust_in_asker / share_trust_range.max) * 100;
    const standing = Math.max(1, share_trust_level(trust_0_to_100) + share_generosity_level_shift(generosity_0_to_100));
    return standing - share_worth_penalty(item_worth);
}

// She gives one unit when, after giving, she still holds at least her keep line (rounded up to whole units),
// the asker still wants it (holds less than her enough),
// and the asker would not end up fuller than her (each read as held out of her own enough), so a gift never bounces straight back.
export function calculate_share_score(input: share_score_input_type): number {
    const asker_wants_it = input.asker_holds < input.asker_enough;
    const giver_has_one = input.giver_holds >= 1;
    if (!asker_wants_it || !giver_has_one) return 0;
    const giver_fill_after = (input.giver_holds - 1) / Math.max(1, input.giver_enough);
    const asker_fill_after = (input.asker_holds + 1) / Math.max(1, input.asker_enough);
    const asker_ends_fuller = asker_fill_after > giver_fill_after;
    if (asker_ends_fuller) return 0;
    const level = share_level(input.giver_generosity, input.giver_trust_in_asker, input.item_worth);
    const keep_line = Math.ceil(share_keep_line(level, input.giver_too_little, input.giver_enough));
    return input.giver_holds - keep_line;
}
