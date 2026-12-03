import { type rts2_modifier_definition_type, rts2_modifier_types } from "../../01_types/rts2/rts2_modifier";

const energyzed1: rts2_modifier_definition_type = {
    type: rts2_modifier_types.energyzed1,
    description: "increases unit speed for 1 hour",
    modifier_duration: 1,
    effects: { speed_mul: 1.5 },
};

export const rts2_modifier_list: readonly rts2_modifier_definition_type[] = [energyzed1];

export function get_rts2_modifier(type: string): rts2_modifier_definition_type | undefined {
    return rts2_modifier_list.find((def) => def.type === type);
}

export function all_rts2_modifiers(): rts2_modifier_definition_type[] {
    return [...rts2_modifier_list];
}
