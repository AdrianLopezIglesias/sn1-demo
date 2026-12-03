import type { rts2_resource_id_type } from "./rts2_resource_id";
import type { rts2_skill_aptitudes_type } from "./rts2_aptitude";

export const rts2_skill_ids = [
    "sun_sassification",
    "heat_water",
    "brew_coffee",
    "press_juice",
    "knead_dough",
    "bake_cake",
    "brew_remedy",
    "make_pollen",
    "make_ovule",
    "spin_thread",
    "saw_plank",
    "fire_pot",
    "melt_glass",
    "sew_quilt",
    "build_lantern",
    "glaze_vase",
    "cook_banquet",
    "carve_charm",
    "build_bed",
    "press_oil",
    "make_paper",
    "weave_cloth",
    "mix_ink",
    "churn_butter",
    "steep_tea",
    "make_soap",
    "bind_book",
    "pack_picnic",
] as const;

export type rts2_skill_id_type = (typeof rts2_skill_ids)[number];

export type rts2_skill_recipe_type = {
    inputs: Partial<Record<rts2_resource_id_type, number>>;
    output: { resource_id: rts2_resource_id_type; amount: number };
};

export type rts2_skill_definition_type = {
    id: rts2_skill_id_type;
    label: string;
    recipe: rts2_skill_recipe_type;
    duration_hours: number;
    // The aptitudes this skill leans on. A skill without them needs nothing to read, and has no ceilings.
    aptitudes?: rts2_skill_aptitudes_type;
};
