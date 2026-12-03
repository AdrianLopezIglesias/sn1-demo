// Commitment: once a worker picks a goal, she sticks with it for a while.
// Her goal's fresh score is multiplied by her commitment every time she weighs her options again,
// so a rival goal must beat it by that much to pull her away.

// A goal she just picked starts at this commitment: a rival must score more than this many times as much to win.
// A share deal she makes or accepts starts here too, and must beat her current goal's score at this bump to be taken.
export const goal_commitment_bump = 4;

// Every time she weighs her options again, the part of her commitment above 1 shrinks by this share.
// Each busy worker is weighed about once every 180 ticks (goal_system: 180 slices, one every tick), so at 0.01 half of the bump is gone after about 69 rounds (about 12400 ticks).
// It never drops below 1: an old goal is weighed like any fresh one, never below it.
export const goal_commitment_decay = 0.01;
