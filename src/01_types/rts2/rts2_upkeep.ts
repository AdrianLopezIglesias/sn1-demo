import type { rts2_resource_id_type } from "./rts2_resource_id";
import type { rts2_modifier_type_id_type } from "./rts2_modifier";

export const rts2_upkeep_ids = {
    sun: "upkeep:sun",
    caffdep: "upkeep:caffdep",
    sassy: "upkeep:sassy",
    hunger: "upkeep:hunger",
    thirst: "upkeep:thirst",
    treat: "upkeep:treat",
    comfort: "upkeep:comfort",
    light: "upkeep:light",
    beauty: "upkeep:beauty",
    feast: "upkeep:feast",
    spirit: "upkeep:spirit",
    rest: "upkeep:rest",
    snack: "upkeep:snack",
    calm: "upkeep:calm",
    clean: "upkeep:clean",
    joy: "upkeep:joy",
} as const;

export type rts2_upkeep_id_type = (typeof rts2_upkeep_ids)[keyof typeof rts2_upkeep_ids];

export type rts2_upkeep_definition_type = {
    id: rts2_upkeep_id_type;
    label: string;
    description: string;
    period_hours: number;
    resource_id: rts2_resource_id_type;
    amount: number;
    fail_hp: number;
    fail_max_frac?: number;
    on_pay_modifier?: rts2_modifier_type_id_type;
};
