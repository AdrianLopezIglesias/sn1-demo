// A worker is born female or male and stays so her whole life.
export type rts2_sex_type = "female" | "male";

// A male's signal to a female: "I can father your child".
export type mate_offer_type = {
    father_id: number;
};

// An accepted offer. Both partners hold the same copy while they are in mating mode.
export type mate_deal_type = {
    mother_id: number;
    father_id: number;
    meet_x: number;
    meet_y: number;
    expires_tick: number;
};

// normal: she lives as usual and may take part in a mating round.
// mating: she has a deal; she only walks to meet her partner until it ends.
export type mate_mode_type = "normal" | "mating";
