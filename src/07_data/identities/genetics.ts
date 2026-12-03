// Every genetic knob for workers lives here.
// Founders roll each gene inside its founder range.
// A child takes each gene from one parent, then it may mutate.

// ---------- mutation ----------

// Each gene value is copied unchanged from the parent with this chance.
// Otherwise it mutates. At 0.5, half of all values move every generation.
export const genetics_inherit_chance = 0.5;

// A mutated gene (importance, knob weights, generosity, banking, distance weight)
// moves up or down by a random amount of at most this share of its range's width.
export const genetics_mutation_step = 0.25;

// ---------- founder ranges ----------

// Desire knobs. Importance is a gene, and so are the two weights on the math's amounts.
// too_little_weight and enough_weight multiply what her needs and banking say she should want.
// The weights never leave their range, not even in children.
export const founder_knob_ranges = {
    importance: { min: 1, max: 30 },
    too_little_weight: { min: 0.5, max: 4 },
    enough_weight: { min: 0.5, max: 4 },
} as const;

// A knob weight the tables do not list: the math's amount, unchanged.
export const missing_knob_weight = 1;

// Generosity: how she values a unit she gives away, in her books (see giving_cost).
// 1 is generous (her own worth for it), 0 is greedy (the highest ask she has heard for it), straight in between.
// Founders roll anywhere in the range; children drift inside it.
export const founder_generosity_range = { min: 0, max: 1 } as const;
export const generosity_limits = { min: 0, max: 1 } as const;

// Naiveness: extra trust she gives every worker on top of her credit with him (see trust_in), in worth.
// Founders start at 0, so a stranger is trusted with exactly the starting credit (share_credit_start, 2).
export const founder_naiveness_range = { min: 0, max: 0 } as const;
export const naiveness_limits = { min: 0, max: 6 } as const;

// Gratitude: the extra trust she adds on top of what a unit she receives is worth to her. 0.2 adds 20%.
// Zeroed for now: founders start at 0 and children stay there, so a receiver writes exactly what a unit is worth to her.
export const founder_gratitude_range = { min: 0, max: 0 } as const;
export const gratitude_limits = { min: 0, max: 1 } as const;

// Banking: at birth her "enough" for every need is her "too little" times this, rounded up.
// At 1 she stocks one need window; at 2 she stocks two.
// Children always stay inside it.
export const banking_range = { min: 1, max: 6 } as const;
// Founders roll in the upper part of it, so the first workers stockpile more.
export const founder_banking_range = { min: 2.5, max: 6 } as const;

// Distance weight: how much she cares about distance when she picks where to fetch from.
// Her distance bonus (1.5 close, 0.25 far) is raised to this power.
// At 1 it is the old bonus; at 3 a close source is worth 3.4 and a far one 0.016.
// Children always stay inside it.
export const distance_weight_range = { min: 1, max: 20 } as const;
// Founders roll in the upper part of it, so the first workers value what is near them more.
export const founder_distance_weight_range = { min: 6, max: 20 } as const;

// ---------- aptitudes ----------

// Founders roll each aptitude (working memory, discipline, planning, fine motion, dexterity) in this range.
export const founder_aptitude_range = { min: 0.1, max: 0.9 } as const;

// A child's aptitude is usually the average of her parents'.
// With this chance she copies one parent's value instead, picked at random.
export const aptitude_copy_parent_chance = 0.3;

// Then, unless it is copied unchanged (genetics_inherit_chance), it moves up or down
// by a random amount of at most this much. It always stays between 0 and 1.
export const aptitude_mutation_step = 0.1;

// ---------- skills ----------

// A founder starts with this many learnable skills, picked at random among the ones her aptitudes can read.
export const founder_skill_count = 5;
// After the founders roll their skills, every learnable recipe is handed out until at least this many founders know it.
export const founder_min_makers_per_recipe = 3;

// A founder's mastery score in each of her starting skills, rolled in this range.
// At 3% start and 0.03 success per point, 21 points is 66% and 29 points is 90%,
// and her ceiling is never below 65% (mastery_success_ceiling), so every founder starts between 65% and 90%.
export const founder_mastery_range = { min: 21, max: 29 } as const;

// A child gets every skill both parents have, and each skill only one parent has with this chance.
// Her mastery in each starts at 0: every generation practices its way up.
export const skill_single_parent_chance = 0.5;

// ---------- body ----------

// A worker's body is three values: hp, speed and carry (how much her bag holds).
// Every worker, founder or child, has the standard body. Bodies are not inherited or mutated.
export type worker_body_type = { hp: number; speed: number; carry: number };
export const standard_worker_body: worker_body_type = { hp: 100, speed: 0.7, carry: 800 };
export type worker_body_id_type = "normal" | "chunky" | "fast";
export const worker_bodies: Record<Exclude<worker_body_id_type, "normal">, worker_body_type> = {
    chunky: { hp: 120, speed: 0.5, carry: 500 },
    fast: { hp: 80, speed: 1.6, carry: 100 },
};

// A child takes each body gene from one parent picked at random, so she can be a hybrid.
// Then each gene may mutate like any other, and stays inside these limits.
export const body_ranges = {
    hp: { min: 40, max: 160 },
    speed: { min: 0.3, max: 2 },
    carry: { min: 50, max: 600 },
} as const;
