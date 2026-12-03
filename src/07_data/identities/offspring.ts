import type { rts2_skill_id_type } from "../../01_types/rts2/rts2_skill";

// Children come from a mother and a father: see mate.ts for when a couple can have one.
// Inheritance and mutation knobs live in genetics.ts.

// How many founders each team starts the run with.
export const founder_workers_per_team = 24;

// Extra founders each team starts with, on top of the standard ones, who all know how to knead dough.
// Dough is their first skill (the one their crafter starts on); their other skills are rolled like any founder's.
export const founder_dough_crafters_per_team = 5;
export const founder_dough_skill_id: rts2_skill_id_type = "knead_dough";

// Extra founders each team starts with, on top of the standard ones, by body. None: every worker is standard.
export const founder_extra_bodies_per_team: Partial<Record<"chunky" | "fast", number>> = {};
