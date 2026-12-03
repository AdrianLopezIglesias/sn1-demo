export const rts2_week_hours = 24 * 7;

// How often each need comes due at its base level, in game hours.
// Change a single need here; change all of them at once with the multiplier below.
export const upkeep_base_period_hours = {
    sun: 1,
    caffdep: 6,
    sassy: 12,
    hunger: 4,
    thirst: 8,
    treat: 12,
    // These six were weekly (rts2_week_hours); now daily.
    comfort: 24,
    light: 24,
    beauty: 24,
    feast: 24,
    spirit: 24,
    rest: 24,
    // At the default need speed every period shows as written: every 2 hours, 6 hours, 12 hours and 36 hours.
    snack: 2,
    calm: 6,
    clean: 12,
    joy: 36,
} as const;

// Every need comes due this many times more slowly than its base period, rounded up to a whole hour.
// At 1, sun every hour and hunger every 4 hours. At 2, sun every 2 hours and hunger every 8 hours.
// Each miss still costs hp. Weekly needs stretch too.
// The Settings tab's need speed divides it live (see upkeep_live_multiplier in rts2_tempo.ts).
// At 4 with the default need speed of 4, every need comes due at exactly its base period (halved from 8, so twice as often).
export const upkeep_period_multiplier = 4;
