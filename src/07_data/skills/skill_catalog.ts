import { by_rts2_resource_sort } from "../resources/resource_catalog";
import type { rts2_sex_type } from "../../01_types/rts2/mate";
import type { identity_id_type } from "../../01_types/rts2/rts2_duty";
import { rts2_resource_ids, type rts2_resource_id_type } from "../../01_types/rts2/rts2_resource_id";
import type { rts2_socket_kind_type } from "../../01_types/rts2/rts2_socket";
import type { rts2_skill_definition_type, rts2_skill_id_type } from "../../01_types/rts2/rts2_skill";
import { rts2_skill_ids } from "../../01_types/rts2/rts2_skill";
import type { mana_component_type } from "../../01_types/components/mana_component";

// Every recipe takes its duration_hours divided by this: at 4, a one-hour recipe takes 15 minutes.
export const rts2_craft_speedup = 4;

// How many game hours one attempt at this recipe takes, before her own craft speed.
export function craft_duration_hours(skill: rts2_skill_definition_type): number {
    return skill.duration_hours / rts2_craft_speedup;
}

export const rts2_skill_catalog: Record<rts2_skill_id_type, rts2_skill_definition_type> = {
    sun_sassification: {
        id: "sun_sassification",
        label: "Sun sassification",
        recipe: {
            inputs: { sun: 3, breeze: 3, fun: 3 },
            output: { resource_id: "sassy", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { planning: { min: 0.1, weight: 0.5 }, discipline: { min: 0.1, weight: 0.5 } },
    },
    heat_water: {
        id: "heat_water",
        label: "Heat water",
        recipe: {
            inputs: { water: 1, heat: 1 },
            output: { resource_id: "hot_water", amount: 1 },
        },
        // Three times as fast as the other one-hour recipes: hot water feeds both coffee and tea.
        duration_hours: 1 / 3,
        aptitudes: { discipline: { min: 0, weight: 0.6 }, working_memory: { min: 0, weight: 0.4 } },
    },
    brew_coffee: {
        id: "brew_coffee",
        label: "Brew coffee",
        recipe: {
            inputs: { hot_water: 1, coffee: 1, mug: 1 },
            output: { resource_id: "coffee_beverage", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { working_memory: { min: 0.1, weight: 0.5 }, fine_motion: { min: 0.1, weight: 0.5 } },
    },
    // Tier 2: 2 fruit and a splash of water make a juice.
    press_juice: {
        id: "press_juice",
        label: "Press juice",
        recipe: {
            inputs: { fruit: 2, water: 1 },
            output: { resource_id: "juice", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { dexterity: { min: 0.1, weight: 0.6 }, discipline: { min: 0, weight: 0.4 } },
    },
    // Tier 2: flour, water and a pinch of salt make a dough.
    knead_dough: {
        id: "knead_dough",
        label: "Knead dough",
        recipe: {
            inputs: { flour: 2, water: 1, salt: 1 },
            output: { resource_id: "dough", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { dexterity: { min: 0.15, weight: 0.6 }, discipline: { min: 0.1, weight: 0.4 } },
    },
    // Tier 3: a dough and a juice, held together by an egg, bake into a cake.
    bake_cake: {
        id: "bake_cake",
        label: "Bake cake",
        recipe: {
            inputs: { dough: 1, juice: 1, egg: 1, cocoa: 1 },
            output: { resource_id: "cake", amount: 1 },
        },
        duration_hours: 2,
        aptitudes: { planning: { min: 0.25, weight: 0.5 }, working_memory: { min: 0.2, weight: 0.5 } },
    },
    // Tier 4: three cakes, three herbs and three honeys steeped in three hot waters make a remedy that heals.
    brew_remedy: {
        id: "brew_remedy",
        label: "Brew remedy",
        recipe: {
            inputs: { cake: 3, herb: 3, honey: 3, hot_water: 3 },
            output: { resource_id: "remedy", amount: 1 },
        },
        duration_hours: 2,
        aptitudes: { working_memory: { min: 0.4, weight: 0.6 }, planning: { min: 0.3, weight: 0.4 } },
    },
    // Tier 4, males only: a cake, two herbs and two hot waters make pollen.
    make_pollen: {
        id: "make_pollen",
        label: "Make pollen",
        recipe: {
            inputs: { cake: 1, herb: 2, hot_water: 2 },
            output: { resource_id: "pollen", amount: 1 },
        },
        duration_hours: 2,
    },
    // Tier 3, females only: a dough, a juice, a herb and a sassy make an ovule.
    make_ovule: {
        id: "make_ovule",
        label: "Make ovule",
        recipe: {
            inputs: { dough: 1, juice: 1, herb: 1, sassy: 1 },
            output: { resource_id: "ovule", amount: 1 },
        },
        duration_hours: 2,
    },
    // Tier 2, weekly parts: two wools spin into a thread.
    spin_thread: {
        id: "spin_thread",
        label: "Spin thread",
        recipe: {
            inputs: { wool: 2 },
            output: { resource_id: "thread", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { fine_motion: { min: 0.15, weight: 0.7 }, discipline: { min: 0.1, weight: 0.3 } },
    },
    // Tier 2, weekly parts: two woods saw into a plank.
    saw_plank: {
        id: "saw_plank",
        label: "Saw plank",
        recipe: {
            inputs: { wood: 2 },
            output: { resource_id: "plank", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { dexterity: { min: 0.15, weight: 0.7 }, discipline: { min: 0.1, weight: 0.3 } },
    },
    // Tier 2, weekly parts: two clays fired with a heat make a pot.
    fire_pot: {
        id: "fire_pot",
        label: "Fire pot",
        recipe: {
            inputs: { clay: 2, heat: 1 },
            output: { resource_id: "pot", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { dexterity: { min: 0.2, weight: 0.5 }, fine_motion: { min: 0.2, weight: 0.5 } },
    },
    // Tier 2, weekly parts: a stone melted with two heats makes a glass.
    melt_glass: {
        id: "melt_glass",
        label: "Melt glass",
        recipe: {
            inputs: { stone: 1, sand: 1, heat: 2 },
            output: { resource_id: "glass", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { planning: { min: 0.3, weight: 0.5 }, discipline: { min: 0.3, weight: 0.5 } },
    },
    // Tier 4, weekly comfort: three threads, a far silk and a herb for colour sew a quilt.
    sew_quilt: {
        id: "sew_quilt",
        label: "Sew quilt",
        recipe: {
            inputs: { thread: 3, silk: 1, herb: 1 },
            output: { resource_id: "quilt", amount: 1 },
        },
        duration_hours: 3,
        aptitudes: { fine_motion: { min: 0.35, weight: 0.6 }, discipline: { min: 0.3, weight: 0.4 } },
    },
    // Tier 4, weekly light: two glasses, a far amber and a honey to burn make a lantern.
    build_lantern: {
        id: "build_lantern",
        label: "Build lantern",
        recipe: {
            inputs: { glass: 2, amber: 1, honey: 1, iron: 1 },
            output: { resource_id: "lantern", amount: 1 },
        },
        duration_hours: 3,
        aptitudes: { fine_motion: { min: 0.4, weight: 0.5 }, planning: { min: 0.35, weight: 0.5 } },
    },
    // Tier 4, weekly beauty: two pots, a far pearl and a salt glaze make a vase.
    glaze_vase: {
        id: "glaze_vase",
        label: "Glaze vase",
        recipe: {
            inputs: { pot: 2, pearl: 1, salt: 1 },
            output: { resource_id: "vase", amount: 1 },
        },
        duration_hours: 3,
        aptitudes: { fine_motion: { min: 0.45, weight: 0.6 }, discipline: { min: 0.3, weight: 0.4 } },
    },
    // Tier 4, weekly feast: two cakes and two juices served in a pot make a banquet. No far part.
    cook_banquet: {
        id: "cook_banquet",
        label: "Cook banquet",
        recipe: {
            inputs: { cake: 2, juice: 2, pot: 1, rice: 2, butter: 1 },
            output: { resource_id: "banquet", amount: 1 },
        },
        duration_hours: 3,
        aptitudes: { planning: { min: 0.4, weight: 0.5 }, working_memory: { min: 0.35, weight: 0.5 } },
    },
    // Tier 4, weekly spirit: the rarest crystal on a thread, rinsed in water, makes a charm.
    carve_charm: {
        id: "carve_charm",
        label: "Carve charm",
        recipe: {
            inputs: { crystal: 1, thread: 1, water: 1 },
            output: { resource_id: "charm", amount: 1 },
        },
        duration_hours: 3,
        aptitudes: { fine_motion: { min: 0.5, weight: 0.6 }, dexterity: { min: 0.4, weight: 0.4 } },
    },
    // Tier 4, weekly rest: three planks, two threads and two wools make a bed. No far part.
    build_bed: {
        id: "build_bed",
        label: "Build bed",
        recipe: {
            inputs: { plank: 3, thread: 2, wool: 2, cotton: 2 },
            output: { resource_id: "bed", amount: 1 },
        },
        duration_hours: 3,
        aptitudes: { planning: { min: 0.35, weight: 0.4 }, dexterity: { min: 0.35, weight: 0.3 }, discipline: { min: 0.3, weight: 0.3 } },
    },
    // Added with the snack, calm, clean and joy needs.
    // Tier 2: three nuts pressed make an oil.
    press_oil: {
        id: "press_oil",
        label: "Press oil",
        recipe: {
            inputs: { nut: 3 },
            output: { resource_id: "oil", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { dexterity: { min: 0.15, weight: 0.6 }, discipline: { min: 0.1, weight: 0.4 } },
    },
    // Tier 2: reeds pulped in water make a paper.
    make_paper: {
        id: "make_paper",
        label: "Make paper",
        recipe: {
            inputs: { reed: 2, water: 1 },
            output: { resource_id: "paper", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { fine_motion: { min: 0.15, weight: 0.6 }, discipline: { min: 0.1, weight: 0.4 } },
    },
    // Tier 2: three cotton woven make a cloth.
    weave_cloth: {
        id: "weave_cloth",
        label: "Weave cloth",
        recipe: {
            inputs: { cotton: 3 },
            output: { resource_id: "cloth", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { fine_motion: { min: 0.2, weight: 0.6 }, dexterity: { min: 0.15, weight: 0.4 } },
    },
    // Tier 2: two berries crushed in water make an ink.
    mix_ink: {
        id: "mix_ink",
        label: "Mix ink",
        recipe: {
            inputs: { berry: 2, water: 1 },
            output: { resource_id: "ink", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { working_memory: { min: 0.1, weight: 0.5 }, fine_motion: { min: 0.1, weight: 0.5 } },
    },
    // Tier 2: two milks and a pinch of salt churn into a butter.
    churn_butter: {
        id: "churn_butter",
        label: "Churn butter",
        recipe: {
            inputs: { milk: 2, salt: 1 },
            output: { resource_id: "butter", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { dexterity: { min: 0.15, weight: 0.7 }, discipline: { min: 0.1, weight: 0.3 } },
    },
    // Tier 3, the calm need: two tea leaves steeped in a hot water.
    steep_tea: {
        id: "steep_tea",
        label: "Steep tea",
        recipe: {
            inputs: { leaf: 2, hot_water: 1 },
            output: { resource_id: "tea", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { working_memory: { min: 0.2, weight: 0.5 }, discipline: { min: 0.2, weight: 0.5 } },
    },
    // Tier 3, the clean need: an oil, a herb and a salt make a soap.
    make_soap: {
        id: "make_soap",
        label: "Make soap",
        recipe: {
            inputs: { oil: 1, herb: 1, salt: 1 },
            output: { resource_id: "soap", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { planning: { min: 0.25, weight: 0.5 }, discipline: { min: 0.25, weight: 0.5 } },
    },
    // Tier 3: three papers bound with an ink and a thread make a book.
    bind_book: {
        id: "bind_book",
        label: "Bind book",
        recipe: {
            inputs: { paper: 3, ink: 1, thread: 1 },
            output: { resource_id: "book", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { working_memory: { min: 0.35, weight: 0.5 }, fine_motion: { min: 0.3, weight: 0.5 } },
    },
    // Tier 4, the joy need: a cake, a tea, a book and a cloth to sit on make a picnic.
    pack_picnic: {
        id: "pack_picnic",
        label: "Pack picnic",
        recipe: {
            inputs: { cake: 1, tea: 1, book: 1, cloth: 1 },
            output: { resource_id: "picnic", amount: 1 },
        },
        duration_hours: 1,
        aptitudes: { planning: { min: 0.4, weight: 0.6 }, working_memory: { min: 0.3, weight: 0.4 } },
    },
};

// Which identities craft at all. Soldiers and tanks start with no skills, learn none and carry no crafter.
export const rts2_crafting_identities: readonly identity_id_type[] = ["civilian"];

export const rts2_socket_skills: Record<rts2_socket_kind_type, readonly rts2_skill_id_type[]> = {
    base: [
        "heat_water",
        "brew_coffee",
        "sun_sassification",
        "press_juice",
        "knead_dough",
        "bake_cake",
        "brew_remedy",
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
    ],
    vault: [],
    spawner: [],
    choke: [],
};

// The skill only one sex knows. Nobody else, not even a base, can make that resource.
export const rts2_sex_skills: Record<rts2_sex_type, readonly rts2_skill_id_type[]> = {
    male: ["make_pollen"],
    female: ["make_ovule"],
};

// Skills a worker is born with by her body, not learned: they always succeed at the usual speed,
// carry no mastery, and are never found on the map.
export const rts2_innate_skill_ids: readonly rts2_skill_id_type[] = ["make_pollen", "make_ovule"];

export function is_innate_skill(skill_id: rts2_skill_id_type): boolean {
    return rts2_innate_skill_ids.includes(skill_id);
}

// Every skill a worker can learn: all of them except the innate ones.
export const rts2_craft_skill_ids: readonly rts2_skill_id_type[] = rts2_skill_ids.filter((id) => !rts2_innate_skill_ids.includes(id));

// The innate skills a worker of this identity and sex is born with.
export function innate_skills_for(identity: identity_id_type, sex: rts2_sex_type | null): rts2_skill_id_type[] {
    if (sex === null || !rts2_crafting_identities.includes(identity)) {
        return [];
    }
    return [...rts2_sex_skills[sex]];
}

export function skills_for_socket(kind: rts2_socket_kind_type): rts2_skill_id_type[] {
    return [...rts2_socket_skills[kind]];
}

export function get_rts2_skill(skill_id: string): rts2_skill_definition_type | undefined {
    return rts2_skill_catalog[skill_id as rts2_skill_id_type];
}

export function can_pay_skill(bag: mana_component_type | undefined, skill_id: rts2_skill_id_type): boolean {
    if (!bag) return false;
    const skill = get_rts2_skill(skill_id);
    if (!skill) return false;
    for (const [id, need] of Object.entries(skill.recipe.inputs)) {
        const held = bag[id as rts2_resource_id_type] ?? 0;
        if (held < (need ?? 0)) return false;
    }
    return true;
}

export function pay_skill(bag: mana_component_type, skill_id: rts2_skill_id_type): boolean {
    const skill = get_rts2_skill(skill_id);
    if (!skill) return false;
    if (!can_pay_skill(bag, skill_id)) return false;
    for (const [id, need] of Object.entries(skill.recipe.inputs)) {
        const key = id as rts2_resource_id_type;
        bag[key] = (bag[key] ?? 0) - (need ?? 0);
    }
    const out = skill.recipe.output;
    bag[out.resource_id] = (bag[out.resource_id] ?? 0) + out.amount;
    return true;
}

// Compares two recipes by what they make, so recipe lists follow the display order (higher tiers first).
export function by_skill_output_sort(left: string, right: string): number {
    const left_output = get_rts2_skill(left)?.recipe.output.resource_id ?? left;
    const right_output = get_rts2_skill(right)?.recipe.output.resource_id ?? right;
    return by_rts2_display_order(left_output, right_output);
}

// ---------- craft tiers ----------
// A good's tier is how many crafting steps it sits above basic goods:
// tier 1 is basic (no recipe makes it), and a crafted good is one tier above its highest ingredient.
// With several recipes for one good, the cheapest (lowest) one counts.

const recipes_by_output = new Map<string, rts2_skill_definition_type[]>();
for (const skill of Object.values(rts2_skill_catalog)) {
    const output_id = skill.recipe.output.resource_id;
    recipes_by_output.set(output_id, [...(recipes_by_output.get(output_id) ?? []), skill]);
}

const craft_tier_cache = new Map<string, number>();

function craft_tier_of(resource_id: string, visiting: ReadonlySet<string>): number {
    const cached = craft_tier_cache.get(resource_id);
    if (cached !== undefined) return cached;
    const makers = recipes_by_output.get(resource_id);
    // A recipe that loops back to itself counts its looping ingredient as basic.
    if (makers === undefined || visiting.has(resource_id)) return 1;
    const next = new Set(visiting).add(resource_id);
    const tier = Math.min(
        ...makers.map((skill) => 1 + Math.max(...Object.keys(skill.recipe.inputs).map((input_id) => craft_tier_of(input_id, next)))),
    );
    craft_tier_cache.set(resource_id, tier);
    return tier;
}

// A good's tier: 1 for basic goods, then one more per crafting step.
export function rts2_craft_tier(resource_id: string): number {
    return craft_tier_of(resource_id, new Set());
}

// Every tier some good sits at, from basic (1) to the most crafted.
export const rts2_craft_tiers: readonly number[] = (() => {
    let highest = 1;
    for (const output_id of recipes_by_output.keys()) highest = Math.max(highest, rts2_craft_tier(output_id));
    return Array.from({ length: highest }, (_, index) => index + 1);
})();

// One good plus everything needed to make it, all the way down to basic goods.
// Picking the banquet gives the banquet, its cakes, juices and pot, and what those are made of.
const item_tree_cache = new Map<string, ReadonlySet<string>>();

export function rts2_item_tree(resource_id: string): ReadonlySet<string> {
    const cached = item_tree_cache.get(resource_id);
    if (cached !== undefined) return cached;
    const tree = new Set<string>();
    const add = (id: string): void => {
        if (tree.has(id)) return;
        tree.add(id);
        const makers = recipes_by_output.get(id) ?? [];
        // The recipe that sets its tier (the cheapest), so the tree shows what is really needed.
        const recipe = makers.find((skill) => 1 + Math.max(...Object.keys(skill.recipe.inputs).map((input_id) => rts2_craft_tier(input_id))) === rts2_craft_tier(id));
        for (const input_id of Object.keys(recipe?.recipe.inputs ?? {})) add(input_id);
    };
    add(resource_id);
    item_tree_cache.set(resource_id, tree);
    return tree;
}

// ---------- the display order ----------
// Every list of resources uses this order, so all pages and all workers read the same:
// higher tiers first (the most crafted on top), then the catalog's sort value within a tier.

export function by_rts2_display_order(left: string, right: string): number {
    const by_tier = rts2_craft_tier(right) - rts2_craft_tier(left);
    if (by_tier !== 0) return by_tier;
    return by_rts2_resource_sort(left, right);
}

// Every resource in the display order.
export const rts2_resource_ids_display_order: readonly rts2_resource_id_type[] = [...rts2_resource_ids].sort(by_rts2_display_order);
