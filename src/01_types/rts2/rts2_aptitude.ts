// The inner traits under every skill. Each worker has a value from 0 to 1 for each one.
// A skill lists the aptitudes it leans on: they decide who can read its recipe,
// and how good she can ever get at it (her ceilings for success and speed).
export const rts2_aptitude_ids = ["working_memory", "discipline", "planning", "fine_motion", "dexterity"] as const;

export type rts2_aptitude_id_type = (typeof rts2_aptitude_ids)[number];

export type rts2_aptitude_values_type = Record<rts2_aptitude_id_type, number>;

// How a skill leans on one aptitude.
// min: the least she needs to read the skill's recipe. weight: how much it counts toward her ceilings.
export type rts2_skill_aptitude_type = { min: number; weight: number };

export type rts2_skill_aptitudes_type = Partial<Record<rts2_aptitude_id_type, rts2_skill_aptitude_type>>;
