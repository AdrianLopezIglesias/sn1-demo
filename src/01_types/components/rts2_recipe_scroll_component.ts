import type { rts2_skill_id_type } from "../rts2/rts2_skill";

// A recipe lying on the map. The first worker who steps on it picks it up.
export type rts2_recipe_scroll_component_type = {
    skill_id: rts2_skill_id_type;
    spawned_tick: number;
};
