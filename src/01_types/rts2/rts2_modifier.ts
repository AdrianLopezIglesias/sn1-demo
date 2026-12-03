declare const rts2_modifier_type_brand: unique symbol;

export type rts2_modifier_type_id_type = "energyzed1" & {
    readonly [rts2_modifier_type_brand]: void;
};

export const rts2_modifier_types = {
    energyzed1: "energyzed1" as rts2_modifier_type_id_type,
} as const;

export type rts2_modifier_effects_type = {
    speed_mul?: number;
};

export type rts2_modifier_definition_type = {
    type: rts2_modifier_type_id_type;
    description: string;
    modifier_duration: number;
    effects: rts2_modifier_effects_type;
};

export type rts2_modifier_instance_type = {
    type: rts2_modifier_type_id_type;
    description: string;
    modified_at: number;
    modifier_duration: number;
};
