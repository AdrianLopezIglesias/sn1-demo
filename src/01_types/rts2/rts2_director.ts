declare const rts2_director_profile_id_brand: unique symbol;

export type rts2_director_instruction_target_type = "civilian" | "soldier" | "tank" | "building" | "generic";

export type rts2_director_profile_id_type = ("idle" | "next") & {
    readonly [rts2_director_profile_id_brand]: void;
};

export const rts2_director_profile_ids = {
    idle: "idle" as rts2_director_profile_id_type,
    next: "next" as rts2_director_profile_id_type,
} as const;
