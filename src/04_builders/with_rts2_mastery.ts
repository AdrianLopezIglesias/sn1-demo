import type { entity_type } from "../01_types/entity";
import type { rts2_mastery_component_type } from "../01_types/components/rts2_mastery_component";

export const with_rts2_mastery =
    (skills: rts2_mastery_component_type["skills"]) =>
    (e: entity_type): entity_type => {
        const copy: rts2_mastery_component_type["skills"] = {};
        for (const [skill_id, mastery] of Object.entries(skills)) {
            if (mastery === undefined) continue;
            copy[skill_id as keyof typeof copy] = { ...mastery };
        }
        e.components.rts2_mastery = { skills: copy };
        return e;
    };
