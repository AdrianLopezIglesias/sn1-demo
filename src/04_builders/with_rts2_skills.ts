import type { entity_type } from "../01_types/entity";
import type { rts2_skill_id_type } from "../01_types/rts2/rts2_skill";

export const with_rts2_skills =
    (skills: readonly rts2_skill_id_type[]) =>
    (e: entity_type): entity_type => {
        e.components.rts2_skills = { skills: [...skills] };
        return e;
    };
