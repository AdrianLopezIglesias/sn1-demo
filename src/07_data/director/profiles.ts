import { type rts2_director_profile_id_type, rts2_director_profile_ids } from "../../01_types/rts2/rts2_director";
import { assign_basic_inventory_management_instruction } from "./instructions/assign_basic_inventory_management";

const instructions = {
    assign_basic_inventory_management: assign_basic_inventory_management_instruction,
};

export type director_instruction_name_type = keyof typeof instructions;

const packs: Record<rts2_director_profile_id_type, readonly director_instruction_name_type[]> = {
    [rts2_director_profile_ids.idle]: [],
    [rts2_director_profile_ids.next]: ["assign_basic_inventory_management"],
};

export const director = {
    instructions,
    packs,
};
