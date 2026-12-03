// Sight: a worker knows only the rooms she has walked into (see rts2_sight.ts).

// What exploring an unknown room next to her known ones is worth to her, on the goal scoreboard.
// Barely above standing idle (0): even a small pick or drop in her known rooms beats it
// (a pick worth a few hundredths still wins), so she explores only when she has nothing meaningful to do there.
// Once she is roaming, her commitment multiplies it (goal_commitment_bump), so keep it tiny.
export const explore_room_score = 0.01;
// A worker who wants a good she knows no stocked spawner for explores as if picking it far away (see evaluate_explore_rooms).
// Only her this many most urgent wants are checked, to keep it quick.
export const explore_wants_checked = 6;

// ---------- the price of exploring ----------
// Walking into an unknown room to learn it costs curiosity. Her birth room is free.
// A room at the middle of the map costs explore_cost_base; every explore_cost_ring_distance further out adds explore_cost_step.
// So the edges of the map are dearer to explore than the middle.
export const explore_cost_resource_id = "curiosity";
export const explore_cost_base = 1;
export const explore_cost_step = 1;
export const explore_cost_ring_distance = 2000;

// On top of the room's own price, a worker pays more the more rooms she already knows:
// explorer_cost_base, doubled (explorer_cost_growth) for every explorer_cost_rooms_per_step rooms she knows.
// With 1, 2 and 16: 1 for her first 16 rooms, then 2, 4, 8, 16, 32...
// So no worker can afford to know the whole map, and workers end up knowing different parts of it.
export const explorer_cost_base = 1;
export const explorer_cost_growth = 2;
export const explorer_cost_rooms_per_step = 16;

// Curiosity: every worker is born with curiosity_start of it, and gains curiosity_gain every curiosity_gain_hours of game time.
// She spends it only on exploring; with none left she waits for her next one.
export const curiosity_start = 350;
export const curiosity_gain = 1;
export const curiosity_gain_hours = 1;
