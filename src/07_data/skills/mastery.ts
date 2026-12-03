// Every knob for how a worker gets good at a skill.
// Mastery is a score of points. Each finished attempt, success or fail, may add one point.
// Her success chance and her speed grow with her points, up to ceilings her aptitudes set.

// ---------- success ----------

// Her success chance with 0 points: a skill she just got from a recipe or from her parents.
export const mastery_start_success = 0.03;

// Each mastery point adds this much success chance, until she reaches her ceiling.
export const mastery_success_per_point = 0.03;

// Her success ceiling for a skill: from lowest (her aptitudes for it are all 0) to highest (all 1).
// The lowest sits at 65% so no founder starts below it (see founder_mastery_range), and a child can practice up to it.
export const mastery_success_ceiling = { lowest: 0.65, highest: 0.98 } as const;

// ---------- speed ----------

// Speed is a multiple of the recipe's usual speed: 1 makes it in its usual time, 2 in half of it.
// With 0 points she works at this speed.
export const mastery_start_speed = 0.5;

// Each mastery point adds this much speed, until she reaches her ceiling.
export const mastery_speed_per_point = 0.05;

// Her speed ceiling for a skill, from lowest (aptitudes all 0) to highest (all 1).
export const mastery_speed_ceiling = { lowest: 1, highest: 2 } as const;

// ---------- growing ----------

// After each finished attempt she gains a point with this chance, divided by (1 + points * slowdown).
// So the first points come quickly and the late ones are rare: at 20 points it is half as likely.
export const mastery_grow_chance = 0.5;
export const mastery_grow_slowdown = 0.05;

// ---------- deciding to try ----------

// A risky craft (success below 1) only starts when the worth of what it makes, times her success chance,
// is more than what its inputs are worth to her. A unit of an input she consumes herself is worth her hunger for it.
// A unit of a pure ingredient (clay, wool) is worth this much, divided by how many of it she holds:
// the more she has piled up, the cheaper one more failed attempt feels.
export const mastery_ingredient_unit_worth = 4;
