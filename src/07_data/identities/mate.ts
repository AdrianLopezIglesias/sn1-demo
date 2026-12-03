import type { desire_importance_type } from "../../01_types/rts2/desire_knob";
import type { rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_sex_type } from "../../01_types/rts2/mate";

// The seed each sex makes and spends to have a child. Only that sex knows how to make it.
export const sex_seed_resource: Record<rts2_sex_type, rts2_resource_id_type> = {
    male: "pollen",
    female: "ovule",
};

// The extra knob each sex carries for its own seed, on top of the identity's knobs.
// A fresh spawn rolls its importance like any other knob. Seeds are consumed, so they weigh above crafting materials.
export const rts2_sex_self_desire_knobs: Record<rts2_sex_type, readonly desire_importance_type[]> = {
    male: [{ resource_id: "pollen", importance: 12 }],
    female: [{ resource_id: "ovule", importance: 12 }],
};

// Once every this many ticks: males send offers to females nearby, each female accepts one.
export const mate_listen_every_ticks = 15;

// A male signals females on his team within this many pixels.
export const mate_hearing_range = 1500;

// An accepted mating deal waits this many ticks for the partners to meet, then it is cancelled.
export const mate_deal_lifetime_ticks = 1200;

// A worker can mate once she is this many cycles old.
export const mate_adult_cycle = 250;

// After having a child, a mother waits this many cycles before she can mate again. Fathers do not wait.
export const mate_mother_rest_cycles = 150;

// A child is born a female with this chance, a male otherwise.
export const mate_female_chance = 0.5;
