import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";

// A worker's "too little" is what she uses in this many game hours.
// One day covers every upkeep at least once.
export const need_window_hours = 24;

// Resources used on an event, not on a clock: she keeps this many on hand.
// Only counted for a worker whose knobs include the resource (pollen for males, ovule for females).
export const event_need_floor: Partial<Record<rts2_resource_id_type, number>> = {
    remedy: 1,
    pollen: 1,
    ovule: 1,
};

// She knows the recipe but never builds these herself, so their ingredients are not her needs.
// Empty for now: she heats her own water with heat picked from a heat spot.
export const unbuilt_resources: readonly rts2_resource_id_type[] = [];

// Her week: "too little" for a good is what she uses in this many game hours, her own recipes included.
export const need_week_hours = 24 * 7;

// Every worker spreads this many points of importance over everything her week needs, by quantity:
// a good she uses 84 of a week gets 84 shares, a good she uses once gets 1.
export const need_points_total = 1000;

// Shares a good gets on top of its weekly quantity, for goods that matter more than how often they are used.
// Only for a worker whose week includes the good (pollen for males, ovule for females, the remedy for everyone).
export const inherent_importance_shares: Partial<Record<rts2_resource_id_type, number>> = {
    remedy: 20,
    ovule: 10,
    pollen: 10,
};

// The ingredients of a crafted good are worth this share of it: the rest is the work of making it.
// A raw good counts 1. Hot water (water and heat) counts 2 / 0.7 = 2.86; a coffee (a bean, a mug, a hot water)
// counts (1 + 1 + 2.86) / 0.7 = 6.94, so in trade one coffee is worth about a bean, a mug and two hot waters.
export const craft_ingredient_share = 0.7;

// Trading only: a craft can fail, so a crafted good costs its ingredients over and over, on average 1 / this many tries.
// Its trade price counts that: each step of a recipe is worth 1 / (0.7 × 0.5) = 2.86 times its ingredients instead of 1 / 0.7.
// Her needs (what she picks and plans for) do not: there a crafted good stays at its ingredients / 0.7.
export const craft_reference_success = 0.5;

// Recipes nested deeper than this are not followed.
export const need_tree_max_depth = 4;
