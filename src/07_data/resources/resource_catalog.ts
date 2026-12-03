import type { rts2_resource_definition_type } from "../../01_types/rts2/rts2_resource_definition";
import type { rts2_resource_id_type, rts2_resource_tier_type } from "../../01_types/rts2/rts2_resource_id";
import { rts2_resource_ids } from "../../01_types/rts2/rts2_resource_id";

export const rts2_resource_catalog: Record<rts2_resource_id_type, rts2_resource_definition_type> = {
    sun: {
        resource_id: "sun",
        sort: 10,
        name: "Sun",
        tier: "stuff",
        icon: "art_rts2_sun",
        fill_color: "#e6c21a",
    },
    shade: {
        resource_id: "shade",
        sort: 20,
        name: "Shade",
        tier: "stuff",
        icon: "art_rts2_shade",
        fill_color: "#3a5a48",
    },
    lounge_chair: {
        resource_id: "lounge_chair",
        sort: 30,
        name: "Lounge chair",
        tier: "stuff",
        icon: "art_rts2_lounge_chair",
        fill_color: "#8b5a2b",
    },
    body: {
        resource_id: "body",
        sort: 40,
        name: "Body",
        tier: "stuff",
        icon: "art_rts2_body",
        fill_color: "#c48a6a",
    },
    music: {
        resource_id: "music",
        sort: 50,
        name: "Music",
        tier: "stuff",
        icon: "art_rts2_music",
        fill_color: "#6a3aa0",
    },
    home: {
        resource_id: "home",
        sort: 60,
        name: "Home",
        tier: "stuff",
        icon: "art_rts2_home",
        fill_color: "#a45a3a",
    },
    water: {
        resource_id: "water",
        sort: 70,
        name: "Water",
        tier: "stuff",
        icon: "art_rts2_water",
        fill_color: "#3d7eff",
    },
    coffee: {
        resource_id: "coffee",
        sort: 80,
        name: "Coffee",
        tier: "stuff",
        icon: "art_rts2_coffee",
        fill_color: "#6b3a1a",
    },
    mug: {
        resource_id: "mug",
        sort: 90,
        name: "Mug",
        tier: "stuff",
        icon: "art_rts2_mug",
        fill_color: "#c8b090",
    },
    hot_water: {
        resource_id: "hot_water",
        sort: 100,
        name: "Hot water",
        tier: "stuff",
        icon: "art_rts2_hot_water",
        fill_color: "#e07040",
    },
    coffee_beverage: {
        resource_id: "coffee_beverage",
        sort: 110,
        name: "Coffee beverage",
        tier: "stuff",
        icon: "art_rts2_coffee_beverage",
        fill_color: "#4a2814",
    },
    fruit: {
        resource_id: "fruit",
        sort: 120,
        name: "Fruit",
        tier: "stuff",
        icon: "art_rts2_fruit",
        fill_color: "#e8603a",
    },
    flour: {
        resource_id: "flour",
        sort: 130,
        name: "Flour",
        tier: "stuff",
        icon: "art_rts2_flour",
        fill_color: "#efe6d0",
    },
    herb: {
        resource_id: "herb",
        sort: 140,
        name: "Herb",
        tier: "stuff",
        icon: "art_rts2_herb",
        fill_color: "#4caf50",
    },
    salt: {
        resource_id: "salt",
        sort: 150,
        name: "Salt",
        tier: "stuff",
        icon: "art_rts2_salt",
        fill_color: "#d8dde3",
    },
    egg: {
        resource_id: "egg",
        sort: 160,
        name: "Egg",
        tier: "stuff",
        icon: "art_rts2_egg",
        fill_color: "#f2d7a0",
    },
    honey: {
        resource_id: "honey",
        sort: 170,
        name: "Honey",
        tier: "stuff",
        icon: "art_rts2_honey",
        fill_color: "#f0a91e",
    },
    juice: {
        resource_id: "juice",
        sort: 180,
        name: "Juice",
        tier: "stuff",
        icon: "art_rts2_juice",
        fill_color: "#f58a2a",
    },
    dough: {
        resource_id: "dough",
        sort: 190,
        name: "Dough",
        tier: "stuff",
        icon: "art_rts2_dough",
        fill_color: "#d9b98a",
    },
    cake: {
        resource_id: "cake",
        sort: 200,
        name: "Cake",
        tier: "stuff",
        icon: "art_rts2_cake",
        fill_color: "#e88fb0",
    },
    remedy: {
        resource_id: "remedy",
        sort: 210,
        name: "Remedy",
        tier: "stuff",
        icon: "art_rts2_remedy",
        fill_color: "#e0304a",
    },
    // Tier 3, made only by males: a father spends 1 to have a child.
    pollen: {
        resource_id: "pollen",
        sort: 220,
        name: "Pollen",
        tier: "stuff",
        icon: "art_rts2_pollen",
        fill_color: "#4a9ae0",
    },
    // Tier 3, made only by females: a mother spends 1 to have a child.
    ovule: {
        resource_id: "ovule",
        sort: 230,
        name: "Ovule",
        tier: "stuff",
        icon: "art_rts2_ovule",
        fill_color: "#e07ab8",
    },
    // Picked on farms. Spun into thread.
    wool: {
        resource_id: "wool",
        sort: 240,
        name: "Wool",
        tier: "stuff",
        icon: "art_rts2_wool",
        fill_color: "#e8e2d0",
    },
    // Dug in wet places. Fired into pots.
    clay: {
        resource_id: "clay",
        sort: 250,
        name: "Clay",
        tier: "stuff",
        icon: "art_rts2_clay",
        fill_color: "#b0603a",
    },
    // Found anywhere. Sawn into planks.
    wood: {
        resource_id: "wood",
        sort: 260,
        name: "Wood",
        tier: "stuff",
        icon: "art_rts2_wood",
        fill_color: "#7a5230",
    },
    // Found anywhere. Melted into glass.
    stone: {
        resource_id: "stone",
        sort: 270,
        name: "Stone",
        tier: "stuff",
        icon: "art_rts2_stone",
        fill_color: "#8a8a8a",
    },
    // Rare: only in groves, far from home.
    silk: {
        resource_id: "silk",
        sort: 280,
        name: "Silk",
        tier: "stuff",
        icon: "art_rts2_silk",
        fill_color: "#f4d8f0",
    },
    // Rare: only in lagoons, far from home.
    pearl: {
        resource_id: "pearl",
        sort: 290,
        name: "Pearl",
        tier: "stuff",
        icon: "art_rts2_pearl",
        fill_color: "#e8f0f4",
    },
    // Rare: only in ruins, far from home.
    amber: {
        resource_id: "amber",
        sort: 300,
        name: "Amber",
        tier: "stuff",
        icon: "art_rts2_amber",
        fill_color: "#e09a20",
    },
    // Rarest: only in the cavern, far from home.
    crystal: {
        resource_id: "crystal",
        sort: 310,
        name: "Crystal",
        tier: "stuff",
        icon: "art_rts2_crystal",
        fill_color: "#8ad8f0",
    },
    // Tier 2: spun from wool.
    thread: {
        resource_id: "thread",
        sort: 320,
        name: "Thread",
        tier: "stuff",
        icon: "art_rts2_thread",
        fill_color: "#d8c8a0",
    },
    // Tier 2: sawn from wood.
    plank: {
        resource_id: "plank",
        sort: 330,
        name: "Plank",
        tier: "stuff",
        icon: "art_rts2_plank",
        fill_color: "#a0703a",
    },
    // Tier 2: clay fired with heat.
    pot: {
        resource_id: "pot",
        sort: 340,
        name: "Pot",
        tier: "stuff",
        icon: "art_rts2_pot",
        fill_color: "#c07040",
    },
    // Tier 2: stone melted with heat.
    glass: {
        resource_id: "glass",
        sort: 350,
        name: "Glass",
        tier: "stuff",
        icon: "art_rts2_glass",
        fill_color: "#a8d8d8",
    },
    // Tier 4: pays the weekly comfort need.
    quilt: {
        resource_id: "quilt",
        sort: 360,
        name: "Quilt",
        tier: "stuff",
        icon: "art_rts2_quilt",
        fill_color: "#c86a8a",
    },
    // Tier 4: pays the weekly light need.
    lantern: {
        resource_id: "lantern",
        sort: 370,
        name: "Lantern",
        tier: "stuff",
        icon: "art_rts2_lantern",
        fill_color: "#f0c040",
    },
    // Tier 4: pays the weekly beauty need.
    vase: {
        resource_id: "vase",
        sort: 380,
        name: "Vase",
        tier: "stuff",
        icon: "art_rts2_vase",
        fill_color: "#4a8ac0",
    },
    // Tier 4: pays the weekly feast need.
    banquet: {
        resource_id: "banquet",
        sort: 390,
        name: "Banquet",
        tier: "stuff",
        icon: "art_rts2_banquet",
        fill_color: "#d0703a",
    },
    // Tier 4: pays the weekly spirit need.
    charm: {
        resource_id: "charm",
        sort: 400,
        name: "Charm",
        tier: "stuff",
        icon: "art_rts2_charm",
        fill_color: "#9a5ae0",
    },
    // Tier 4: pays the weekly rest need.
    bed: {
        resource_id: "bed",
        sort: 410,
        name: "Bed",
        tier: "stuff",
        icon: "art_rts2_bed",
        fill_color: "#6a4a8a",
    },
    ease: {
        resource_id: "ease",
        sort: 420,
        name: "Ease",
        tier: "feel",
        icon: "art_rts2_ease",
        fill_color: "#3cb86a",
    },
    breeze: {
        resource_id: "breeze",
        sort: 430,
        name: "Breeze",
        tier: "feel",
        icon: "art_rts2_breeze",
        fill_color: "#7ec8b0",
    },
    heat: {
        resource_id: "heat",
        sort: 440,
        name: "Heat",
        tier: "feel",
        icon: "art_rts2_heat",
        fill_color: "#e04545",
    },
    fun: {
        resource_id: "fun",
        sort: 450,
        name: "Fun",
        tier: "feel",
        icon: "art_rts2_fun",
        fill_color: "#e05a8a",
    },
    peace: {
        resource_id: "peace",
        sort: 460,
        name: "Peace",
        tier: "feel",
        icon: "art_rts2_peace",
        fill_color: "#3d7eff",
    },
    taste: {
        resource_id: "taste",
        sort: 470,
        name: "Taste",
        tier: "verb",
        icon: "art_rts2_taste",
        fill_color: "#c43a4a",
    },
    sleep: {
        resource_id: "sleep",
        sort: 480,
        name: "Sleep",
        tier: "verb",
        icon: "art_rts2_sleep",
        fill_color: "#2a2460",
    },
    laugh: {
        resource_id: "laugh",
        sort: 490,
        name: "Laugh",
        tier: "verb",
        icon: "art_rts2_laugh",
        fill_color: "#e6c21a",
    },
    elegant: {
        resource_id: "elegant",
        sort: 500,
        name: "Elegant",
        tier: "characteristic",
        icon: "art_rts2_elegant",
        fill_color: "#d8c8b0",
    },
    sassy: {
        resource_id: "sassy",
        sort: 510,
        name: "Sassy",
        tier: "characteristic",
        icon: "art_rts2_sassy",
        fill_color: "#e04ad0",
    },
    smart: {
        resource_id: "smart",
        sort: 520,
        name: "Smart",
        tier: "characteristic",
        icon: "art_rts2_smart",
        fill_color: "#2a6a8a",
    },
    serious: {
        resource_id: "serious",
        sort: 530,
        name: "Serious",
        tier: "characteristic",
        icon: "art_rts2_serious",
        fill_color: "#4a4034",
    },
    // Tier 1: picked from a berry bush. Eaten as a snack, or pressed into ink.
    berry: {
        resource_id: "berry",
        sort: 550,
        name: "Berry",
        tier: "stuff",
        icon: "art_rts2_berry",
        fill_color: "#c8324a",
    },
    // Tier 1: picked from a tea shrub, steeped into tea.
    leaf: {
        resource_id: "leaf",
        sort: 560,
        name: "Tea leaf",
        tier: "stuff",
        icon: "art_rts2_leaf",
        fill_color: "#5a9a4a",
    },
    // Tier 1: gathered under nut trees, pressed into oil.
    nut: {
        resource_id: "nut",
        sort: 570,
        name: "Nut",
        tier: "stuff",
        icon: "art_rts2_nut",
        fill_color: "#8a6a3a",
    },
    // Tier 1: from a dairy, churned into butter.
    milk: {
        resource_id: "milk",
        sort: 580,
        name: "Milk",
        tier: "stuff",
        icon: "art_rts2_milk",
        fill_color: "#f4f0e4",
    },
    // Tier 1: cut by the water, pulped into paper.
    reed: {
        resource_id: "reed",
        sort: 590,
        name: "Reed",
        tier: "stuff",
        icon: "art_rts2_reed",
        fill_color: "#9ab05a",
    },
    // Tier 1: picked from a cotton field, woven into cloth and stuffed into beds.
    cotton: {
        resource_id: "cotton",
        sort: 600,
        name: "Cotton",
        tier: "stuff",
        icon: "art_rts2_cotton",
        fill_color: "#f0f0f0",
    },
    // Tier 1: dug from a dune, melted into glass.
    sand: {
        resource_id: "sand",
        sort: 610,
        name: "Sand",
        tier: "stuff",
        icon: "art_rts2_sand",
        fill_color: "#e0c890",
    },
    // Tier 1: rare, mined far from home; holds a lantern together.
    iron: {
        resource_id: "iron",
        sort: 620,
        name: "Iron",
        tier: "stuff",
        icon: "art_rts2_iron",
        fill_color: "#6a7480",
    },
    // Tier 1: from a cocoa tree, baked into cake.
    cocoa: {
        resource_id: "cocoa",
        sort: 630,
        name: "Cocoa",
        tier: "stuff",
        icon: "art_rts2_cocoa",
        fill_color: "#6a3a20",
    },
    // Tier 1: from a paddy, cooked for a banquet.
    rice: {
        resource_id: "rice",
        sort: 640,
        name: "Rice",
        tier: "stuff",
        icon: "art_rts2_rice",
        fill_color: "#f0ead0",
    },
    // Tier 2: pressed from nuts.
    oil: {
        resource_id: "oil",
        sort: 650,
        name: "Oil",
        tier: "stuff",
        icon: "art_rts2_oil",
        fill_color: "#d8c040",
    },
    // Tier 2: reeds pulped with water.
    paper: {
        resource_id: "paper",
        sort: 660,
        name: "Paper",
        tier: "stuff",
        icon: "art_rts2_paper",
        fill_color: "#f4f0e0",
    },
    // Tier 2: woven from cotton.
    cloth: {
        resource_id: "cloth",
        sort: 670,
        name: "Cloth",
        tier: "stuff",
        icon: "art_rts2_cloth",
        fill_color: "#d0a8c8",
    },
    // Tier 2: berries crushed with water.
    ink: {
        resource_id: "ink",
        sort: 680,
        name: "Ink",
        tier: "stuff",
        icon: "art_rts2_ink",
        fill_color: "#3a3a8a",
    },
    // Tier 2: milk churned with a pinch of salt.
    butter: {
        resource_id: "butter",
        sort: 690,
        name: "Butter",
        tier: "stuff",
        icon: "art_rts2_butter",
        fill_color: "#f0d870",
    },
    // Tier 3: tea leaves steeped in hot water. Pays the calm need.
    tea: {
        resource_id: "tea",
        sort: 700,
        name: "Tea",
        tier: "stuff",
        icon: "art_rts2_tea",
        fill_color: "#8ab070",
    },
    // Tier 3: oil, herb and salt. Pays the clean need.
    soap: {
        resource_id: "soap",
        sort: 710,
        name: "Soap",
        tier: "stuff",
        icon: "art_rts2_soap",
        fill_color: "#a8d8e0",
    },
    // Tier 3: paper bound with ink and thread.
    book: {
        resource_id: "book",
        sort: 720,
        name: "Book",
        tier: "stuff",
        icon: "art_rts2_book",
        fill_color: "#8a4a3a",
    },
    // Tier 4: a cake, a tea, a book and a cloth to sit on. Pays the joy need.
    picnic: {
        resource_id: "picnic",
        sort: 730,
        name: "Picnic",
        tier: "stuff",
        icon: "art_rts2_picnic",
        fill_color: "#e07a5a",
    },
    curiosity: {
        resource_id: "curiosity",
        sort: 540,
        name: "Curiosity",
        tier: "feel",
        icon: "art_rts2_curiosity",
        fill_color: "#5a9ad0",
    },
};

export function get_rts2_resource(resource_id: string): rts2_resource_definition_type | undefined {
    if (!(rts2_resource_ids as readonly string[]).includes(resource_id)) {
        return undefined;
    }
    return rts2_resource_catalog[resource_id as rts2_resource_id_type];
}

export function rts2_resources_of_tier(tier: rts2_resource_tier_type): rts2_resource_id_type[] {
    return rts2_resource_ids.filter((id) => rts2_resource_catalog[id].tier === tier);
}

export function empty_rts2_resource_weights(): Record<rts2_resource_id_type, number> {
    const weights = {} as Record<rts2_resource_id_type, number>;
    for (const id of rts2_resource_ids) weights[id] = 0;
    return weights;
}

// ---------- the sort value ----------
// Lists show resources in the display order (by_rts2_display_order in skill_catalog.ts):
// higher tiers first, then this sort value within a tier.

// A resource's sort value. Something the catalog does not know goes last.
export function rts2_resource_sort(resource_id: string): number {
    return get_rts2_resource(resource_id)?.sort ?? Number.POSITIVE_INFINITY;
}

// Compares two resources by their sort value alone, for Array.sort. Equal values keep their order.
export function by_rts2_resource_sort(left: string, right: string): number {
    return rts2_resource_sort(left) - rts2_resource_sort(right);
}
