import type { entity_type } from "../01_types/entity";
import type { rts2_skill_id_type } from "../01_types/rts2/rts2_skill";

export const with_rts2_recipe_scroll =
    (skill_id: rts2_skill_id_type, spawned_tick: number) =>
    (e: entity_type): entity_type => {
        e.components.rts2_recipe_scroll = { skill_id, spawned_tick };
        return e;
    };
