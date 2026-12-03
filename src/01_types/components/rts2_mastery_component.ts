import type { rts2_skill_id_type } from "../rts2/rts2_skill";

// How practiced she is at one skill she has access to.
// score: her mastery points. Every finished attempt, success or fail, may add one.
export type rts2_skill_mastery_type = {
    score: number;
    attempts: number;
    successes: number;
};

// Her mastery of each skill she has access to. Access itself is the list in rts2_skills.
// A crafter without this component (a station, a base) always succeeds at its usual speed.
export type rts2_mastery_component_type = {
    skills: Partial<Record<rts2_skill_id_type, rts2_skill_mastery_type>>;
};
